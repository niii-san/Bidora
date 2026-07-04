// Imported from the concrete module (not the config barrel) to avoid a
// circular import: config/index -> start-server -> app -> middlewares
import { redisClient } from "../config/redis-client";

const SUSPENDED_KEY = (userId: string) => `auth:suspended:${userId}`;

/**
 * Redis denylist that makes an account suspension take effect immediately,
 * without waiting for the user's access token (15m) to expire. The DB
 * `users.status` column stays the source of truth — this is a fast path
 * checked by `requireAuth` on every authenticated request.
 */
export async function markUserSuspended(userId: string): Promise<void> {
    await redisClient.set(SUSPENDED_KEY(userId), "1");
}

export async function clearUserSuspended(userId: string): Promise<void> {
    await redisClient.del(SUSPENDED_KEY(userId));
}

export async function isUserSuspended(userId: string): Promise<boolean> {
    return (await redisClient.exists(SUSPENDED_KEY(userId))) === 1;
}
