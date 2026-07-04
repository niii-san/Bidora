import { pgSchema } from "../db";
import { UserRole, UserStatus } from "../types";

type UserRow = typeof pgSchema.usersTable.$inferSelect;

export function avatarUrlFor(avatarPath: string | null): string | null {
    return avatarPath ? `/static/images/avatars/${avatarPath}` : null;
}

// The authenticated user's own view of their account
export type PublicUser = {
    id: string;
    fullName: string;
    emailAddress: string;
    phoneNumber: string;
    isEmailAddressVerified: boolean;
    role: UserRole;
    status: UserStatus;
    avatarUrl: string | null;
    bio: string | null;
    location: string | null;
    sellerVerified: boolean;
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
        avatarUrl: avatarUrlFor(user.avatarPath),
        bio: user.bio,
        location: user.location,
        sellerVerified: user.sellerVerifiedAt !== null,
        createdAt: user.createdAt
    };
}
