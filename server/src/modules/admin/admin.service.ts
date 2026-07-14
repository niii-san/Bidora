import { v4 } from "uuid";
import { AdminRepository } from "./admin.repository";
import { AuthTokenStore } from "../auth/auth.token-store";
import { ListUsersQuery } from "./admin.types";
import { HttpError, sanitizeUser, PublicUser } from "../../utils";
import { ErrorCodes } from "../../constants";
import { markUserSuspended, clearUserSuspended } from "../../lib/suspension";
import { pgSchema } from "../../db";
import { UserRole } from "../../types";

const ROLES: UserRole[] = ["user", "moderator", "admin"];

type UserRow = typeof pgSchema.usersTable.$inferSelect;

// Admin views additionally see suspension details — still never the
// password/loginAttempts fields
export type AdminUserView = PublicUser & {
    suspendedAt: Date | null;
    suspensionReason: string | null;
    balance: number;
};

function toAdminUserView(user: UserRow): AdminUserView {
    return {
        ...sanitizeUser(user),
        suspendedAt: user.suspendedAt,
        suspensionReason: user.suspensionReason,
        balance: user.balance
    };
}

function userNotFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "User not found",
        []
    );
}

export class AdminService {
    constructor(
        private readonly repository: AdminRepository,
        private readonly tokenStore: AuthTokenStore
    ) {}

    async listUsers(query: ListUsersQuery) {
        const { users, total } = await this.repository.listUsers(query);
        return { users: users.map(toAdminUserView), total };
    }

    /**
     * Suspends an account: flips the DB status, revokes every session
     * (refresh tokens) and denylists the user in Redis so live access
     * tokens die immediately. Active listings are hidden by the public
     * listing queries filtering on seller status.
     */
    async suspendUser(
        actorId: string,
        targetId: string,
        reason: string | null
    ): Promise<AdminUserView> {
        const target = await this.repository.getUserById(targetId);
        if (!target) throw userNotFoundError();

        if (target.id === actorId) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "You cannot suspend your own account",
                []
            );
        }

        if (target.role === "admin") {
            throw new HttpError(
                403,
                ErrorCodes.auth.forbidden.code,
                "Administrator accounts cannot be suspended",
                []
            );
        }

        if (target.status === "suspended") {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "This account is already suspended",
                []
            );
        }

        const user = await this.repository.suspendUser(targetId, reason);
        if (!user) throw userNotFoundError();

        await this.tokenStore.revokeAllUserTokens(targetId);
        await markUserSuspended(targetId);

        await this.repository.insertAuditLog({
            id: v4(),
            actorId,
            action: "user.suspend",
            targetType: "user",
            targetId,
            details: { reason }
        });

        return toAdminUserView(user);
    }

    async unsuspendUser(
        actorId: string,
        targetId: string
    ): Promise<AdminUserView> {
        const target = await this.repository.getUserById(targetId);
        if (!target) throw userNotFoundError();

        if (target.status !== "suspended") {
            throw new HttpError(
                409,
                ErrorCodes.resource.alreadyExists.code,
                "This account is not suspended",
                []
            );
        }

        const user = await this.repository.unsuspendUser(targetId);
        if (!user) throw userNotFoundError();

        await clearUserSuspended(targetId);

        await this.repository.insertAuditLog({
            id: v4(),
            actorId,
            action: "user.unsuspend",
            targetType: "user",
            targetId,
            details: {}
        });

        return toAdminUserView(user);
    }

    /**
     * Changes a user's role. Refresh sessions are revoked so the new role
     * takes effect on the next token issue; the ADMIN_EMAIL bootstrap account
     * is re-promoted on restart, so it can't be permanently demoted here.
     */
    async changeRole(
        actorId: string,
        targetId: string,
        role: UserRole
    ): Promise<AdminUserView> {
        if (!ROLES.includes(role)) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "Invalid role",
                []
            );
        }
        if (targetId === actorId) {
            throw new HttpError(
                400,
                ErrorCodes.input.invalid.code,
                "You cannot change your own role",
                []
            );
        }

        const target = await this.repository.getUserById(targetId);
        if (!target) throw userNotFoundError();
        if (target.role === role) return toAdminUserView(target);

        const user = await this.repository.updateRole(targetId, role);
        if (!user) throw userNotFoundError();

        // drop existing sessions so the new role claim is re-issued
        await this.tokenStore.revokeAllUserTokens(targetId);

        await this.repository.insertAuditLog({
            id: v4(),
            actorId,
            action: "user.role_change",
            targetType: "user",
            targetId,
            details: { from: target.role, to: role }
        });

        return toAdminUserView(user);
    }
}
