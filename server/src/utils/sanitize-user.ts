import { pgSchema } from "../db";
import { UserRole, UserStatus } from "../types";

type UserRow = typeof pgSchema.usersTable.$inferSelect;

export type PublicUser = {
    id: string;
    fullName: string;
    emailAddress: string;
    phoneNumber: string;
    isEmailAddressVerified: boolean;
    role: UserRole;
    status: UserStatus;
    createdAt: Date;
};

// Never send password/loginAttempts/lastLoginAttemptAt to clients
export function sanitizeUser(user: UserRow): PublicUser {
    return {
        id: user.id,
        fullName: user.fullName,
        emailAddress: user.emailAddress,
        phoneNumber: user.phoneNumber,
        isEmailAddressVerified: user.isEmailAddressVerified ?? false,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt
    };
}
