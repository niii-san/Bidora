import { AuthRepository } from "./auth.repository";
import { v4 } from "uuid";
import { LoginDto, SignupDto } from "./auth.dto";
import {
    generateAccessToken,
    generateRefreshToken,
    HttpError
} from "../../utils";
import { AppRequirements, ErrorCodes } from "../../constants";
import bcrypt from "bcrypt";
import { ENV } from "../../config";

export class AuthService {
    constructor(private readonly repository: AuthRepository) {}

    async singupUser(dto: SignupDto) {
        if (
            dto.password.length < AppRequirements.auth.password.length.min.value
        ) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                AppRequirements.auth.password.length.min.errorMessage,
                [
                    {
                        field: "password",
                        code: ErrorCodes.input.invalid.code,
                        message:
                            AppRequirements.auth.password.length.min
                                .errorMessage
                    }
                ]
            );
        }

        if (
            dto.password.length > AppRequirements.auth.password.length.max.value
        ) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                AppRequirements.auth.password.length.max.errorMessage,
                [
                    {
                        field: "password",
                        code: ErrorCodes.input.invalid.code,
                        message:
                            AppRequirements.auth.password.length.max
                                .errorMessage
                    }
                ]
            );
        }
        const emailAlreadyExists = await this.repository.getUserByEmailAddress(
            dto.emailAddress
        );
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

        const hashedPassword = await bcrypt.hash(dto.password, 5);

        const createUserPayload = {
            id: v4(),
            fullName: dto.fullName,
            phoneNumber: dto.phoneNumber,
            emailAddress: dto.emailAddress.trim().toLowerCase(),
            isEmailAddressVerified: false,
            password: hashedPassword
        };

        const user = await this.repository.createUser(createUserPayload);

        return user;
    }

    async loginUser(dto: LoginDto) {
        const minimumLoginTimeInMs = 4000; // 4 seconds
        const startTime = Date.now();

        const emailAddress = dto.emailAddress.trim().toLowerCase();
        const password = dto.password;

        const user = await this.repository.getUserByEmailAddress(emailAddress);

        if (!user) {
            const endTime = Date.now();
            const elapsedTime = endTime - startTime;
            const timeToWait = minimumLoginTimeInMs - elapsedTime;

            if (elapsedTime < minimumLoginTimeInMs) {
                await new Promise((resolve) => setTimeout(resolve, timeToWait));
            }
            throw new HttpError(
                400,
                ErrorCodes.resource.notFound.code,
                "Invalid credentials,E",
                []
            );
        }
        if (user.loginAttempts >= ENV.AUTH_ALLOWED_LOGIN_ATTEMPTS) {
            throw new HttpError(
                429,
                ErrorCodes.auth.accountLocked.code,
                "Account locked due to too many failed login attempts. Contact support to unlock your account.",
                []
            );
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            // If the password is invalid, update the last login attempt timestamp and increase the login attempts count
            await this.repository.updateUserLastLoginAttemptAt(
                user.id,
                new Date()
            );
            await this.repository.increaseUserLoginAttempts(user.id);

            const endTime = Date.now();
            const elapsedTime = endTime - startTime;
            const timeToWait = minimumLoginTimeInMs - elapsedTime;

            if (elapsedTime < minimumLoginTimeInMs) {
                await new Promise((resolve) => setTimeout(resolve, timeToWait));
            }

            throw new HttpError(
                400,
                ErrorCodes.auth.unauthorized.code,
                "Invalid credentials,P",
                []
            );
        }

        const accessToken = generateAccessToken(
            user.id,
            user.emailAddress,
            user.fullName
        );
        const refreshToken = generateRefreshToken(
            user.id,
            user.emailAddress,
            user.fullName
        );

        // if login is successful, reset the login attempts count and nullify the last login attempt timestamp

        await this.repository.resetUserLoginAttempts(user.id);
        await this.repository.updateUserLastLoginAttemptAt(user.id, null);

        const endTime = Date.now();
        const elapsedTime = endTime - startTime;
        const timeToWait = minimumLoginTimeInMs - elapsedTime;

        if (elapsedTime < minimumLoginTimeInMs) {
            await new Promise((resolve) => setTimeout(resolve, timeToWait));
        }

        return {
            user,
            tokens: {
                accessToken,
                refreshToken
            }
        };

        // return {
        //     user: {
        //         id: user.id,
        //         fullName: user.fullName,
        //         phoneNumber: user.phoneNumber,
        //         emailAddress: user.emailAddress
        //     },
        //     tokens: {
        //         accessToken,
        //         refreshToken
        //     }
        // };
    }
}
