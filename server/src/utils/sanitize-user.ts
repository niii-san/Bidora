import { pgSchema } from "../db";

type UserRow = typeof pgSchema.usersTable.$inferSelect;

export type PublicUser = {
    id: string;
    fullName: string;
    emailAddress: string;
    phoneNumber: string;
    isEmailAddressVerified: boolean;
};

// Never send password/loginAttempts/lastLoginAttemptAt to clients
export function sanitizeUser(user: UserRow): PublicUser {
    return {
        id: user.id,
        fullName: user.fullName,
        emailAddress: user.emailAddress,
        phoneNumber: user.phoneNumber,
        isEmailAddressVerified: user.isEmailAddressVerified ?? false
    };
}
