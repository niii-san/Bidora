// Must stay in sync with userRoleEnum / userStatusEnum in src/db/schema/users.ts
export type UserRole = "user" | "moderator" | "admin";
export type UserStatus = "active" | "suspended";

export type AuthUser = {
    id: string;
    emailAddress: string;
    fullName: string;
    role: UserRole;
};
