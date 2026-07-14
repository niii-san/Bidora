import { AuthRepository } from "./auth.repository";
import { AuthTokenStore } from "./auth.token-store";
import { NotificationsService } from "../notifications/notifications.service";
import { v4 } from "uuid";
import { LoginDto, SignupDto } from "./auth.dto";
import {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    getTokenRemainingSeconds,
    sanitizeUser,
    HttpError,
    PublicUser
} from "../../utils";
import { AppRequirements, ErrorCodes } from "../../constants";
import bcrypt from "bcrypt";
import { ENV } from "../../config";
import { pgSchema } from "../../db";

type UserRow = typeof pgSchema.usersTable.$inferSelect;

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface AuthResult {
    user: PublicUser;
    tokens: AuthTokens;
}

const BCRYPT_COST = 12;

// Computed once at startup. Logins for unknown emails compare against this
// hash so they cost the same bcrypt work as a real comparison — response
// timing cannot reveal whether an account exists.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(v4(), BCRYPT_COST);

function invalidCredentialsError() {
    return new HttpError(
        401,
        ErrorCodes.auth.unauthorized.code,
        "Invalid email address or password",
        []
    );
}

function accountSuspendedError() {
    return new HttpError(
        403,
        ErrorCodes.auth.accountSuspended.code,
        "Your account has been suspended",
        []
    );
}

export class AuthService {
    constructor(
        private readonly repository: AuthRepository,
        private readonly tokenStore: AuthTokenStore,
        private readonly notifications: NotificationsService
    ) {}

    async signupUser(dto: SignupDto): Promise<AuthResult> {
        const emailAddress = dto.emailAddress.trim().toLowerCase();

        const emailAlreadyExists =
            await this.repository.getUserByEmailAddress(emailAddress);
        if (emailAlreadyExists)
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "This email address is already linked to another account",
                [
                    {
                        field: "emailAddress",
                        code: ErrorCodes.resource.alreadyExists.code,
                        message:
                            "This email address is already linked to another account"
                    }
                ]
            );

        const hashedPassword = await bcrypt.hash(dto.password, BCRYPT_COST);

        // The env-designated admin account is promoted the moment it signs up
        const isBootstrapAdmin =
            emailAddress === ENV.ADMIN_EMAIL.trim().toLowerCase();

        const user = await this.repository.createUser({
            id: v4(),
            fullName: dto.fullName,
            phoneNumber: dto.phoneNumber,
            emailAddress,
            isEmailAddressVerified: false,
            password: hashedPassword,
            role: isBootstrapAdmin ? "admin" : "user"
        });

        const tokens = await this.issueTokens(user);

        // Onboarding welcome — best-effort, never blocks signup
        const firstName = user.fullName.split(" ")[0] || user.fullName;
        await this.notifications.dispatch({
            userId: user.id,
            type: "welcome",
            title: `Welcome to Bidora, ${firstName}!`,
            body: "Your account is ready. Browse live auctions, top up your wallet, and start bidding — good luck out there.",
            data: { url: "/listings" },
            ctaLabel: "Browse auctions"
        });

        return { user: sanitizeUser(user), tokens };
    }

    async loginUser(dto: LoginDto): Promise<AuthResult> {
        const emailAddress = dto.emailAddress.trim().toLowerCase();

        const user =
            await this.repository.getUserByEmailAddress(emailAddress);

        if (!user) {
            // Equalize timing with the real-password path below
            await bcrypt.compare(dto.password, DUMMY_PASSWORD_HASH);
            throw invalidCredentialsError();
        }

        if (user.loginAttempts >= ENV.AUTH_ALLOWED_LOGIN_ATTEMPTS) {
            const lockedUntil =
                (user.lastLoginAttemptAt?.getTime() ?? 0) +
                AppRequirements.auth.lockout.durationMs.value;

            if (Date.now() < lockedUntil) {
                throw new HttpError(
                    429,
                    ErrorCodes.auth.accountLocked.code,
                    AppRequirements.auth.lockout.durationMs.errorMessage,
                    []
                );
            }
            // Lockout window has passed — give the user a fresh set of attempts
            await this.repository.resetUserLoginAttempts(user.id);
        }

        const isPasswordValid = await bcrypt.compare(
            dto.password,
            user.password
        );
        if (!isPasswordValid) {
            await this.repository.recordFailedLoginAttempt(user.id);
            throw invalidCredentialsError();
        }

        // Only revealed after a valid password so account status can't be
        // probed without credentials
        if (user.status === "suspended") {
            throw accountSuspendedError();
        }

        if (user.loginAttempts > 0) {
            await this.repository.resetUserLoginAttempts(user.id);
        }

        const tokens = await this.issueTokens(user);
        return { user: sanitizeUser(user), tokens };
    }

    /**
     * Rotates a refresh token: the presented token is consumed (single use)
     * and a new pair is issued. Presenting an already-consumed token is
     * treated as theft — every session for that user is revoked.
     */
    async refreshUserTokens(refreshToken: string): Promise<AuthResult> {
        const payload = verifyRefreshToken(refreshToken);
        if (!payload) {
            throw new HttpError(
                401,
                ErrorCodes.auth.unauthorized.code,
                "Session expired or invalid",
                []
            );
        }

        const consumed = await this.tokenStore.consumeRefreshToken(
            payload.jti,
            payload.sub
        );
        if (!consumed) {
            await this.tokenStore.revokeAllUserTokens(payload.sub);
            throw new HttpError(
                401,
                ErrorCodes.auth.unauthorized.code,
                "Session revoked, please login again",
                []
            );
        }

        const user = await this.repository.getUserById(payload.sub);
        if (!user) {
            throw new HttpError(
                401,
                ErrorCodes.auth.unauthorized.code,
                "Session expired or invalid",
                []
            );
        }

        if (user.status === "suspended") {
            throw accountSuspendedError();
        }

        const tokens = await this.issueTokens(user);
        return { user: sanitizeUser(user), tokens };
    }

    async logoutUser(refreshToken?: string): Promise<void> {
        if (!refreshToken) return;
        const payload = verifyRefreshToken(refreshToken);
        if (payload) {
            await this.tokenStore.consumeRefreshToken(
                payload.jti,
                payload.sub
            );
        }
    }

    async getMe(userId: string): Promise<PublicUser> {
        const user = await this.repository.getUserById(userId);
        if (!user) {
            throw new HttpError(
                401,
                ErrorCodes.auth.unauthorized.code,
                "Account no longer exists",
                []
            );
        }
        return sanitizeUser(user);
    }

    private async issueTokens(user: UserRow): Promise<AuthTokens> {
        const jti = v4();
        const accessToken = generateAccessToken({
            sub: user.id,
            emailAddress: user.emailAddress,
            fullName: user.fullName,
            role: user.role
        });
        const refreshToken = generateRefreshToken(user.id, jti);

        await this.tokenStore.saveRefreshToken(
            jti,
            user.id,
            getTokenRemainingSeconds(refreshToken)
        );

        return { accessToken, refreshToken };
    }
}
