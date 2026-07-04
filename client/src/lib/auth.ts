import "server-only";
import { apiFetch } from "./api";

export interface User {
    id: string;
    fullName: string;
    emailAddress: string;
    phoneNumber: string;
    isEmailAddressVerified: boolean;
}

/** Current user from the API session cookies, or null when not logged in. */
export async function getCurrentUser(): Promise<User | null> {
    const res = await apiFetch<{ user: User }>("/auth/me");
    return res.ok ? (res.data?.user ?? null) : null;
}
