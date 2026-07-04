import "server-only";
import { apiFetch } from "./api";
import type { User } from "./types";

export type { User };

/** Current user from the API session cookies, or null when not logged in. */
export async function getCurrentUser(): Promise<User | null> {
    const res = await apiFetch<{ user: User }>("/auth/me");
    return res.ok ? (res.data?.user ?? null) : null;
}
