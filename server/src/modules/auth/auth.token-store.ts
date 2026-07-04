import { RedisClient } from "../../config/redis-client";

const REFRESH_KEY = (jti: string) => `auth:refresh:${jti}`;
const USER_TOKENS_KEY = (userId: string) => `auth:user-tokens:${userId}`;

/**
 * Allowlist of active refresh tokens (by jti) in Redis.
 * A refresh token is only valid while its jti exists here, which makes
 * rotation, logout and revoke-all possible without a DB round trip.
 */
export class AuthTokenStore {
    constructor(private readonly redis: RedisClient) {}

    async saveRefreshToken(jti: string, userId: string, ttlSeconds: number) {
        await this.redis
            .multi()
            .set(REFRESH_KEY(jti), userId, "EX", ttlSeconds)
            .sadd(USER_TOKENS_KEY(userId), jti)
            .expire(USER_TOKENS_KEY(userId), ttlSeconds)
            .exec();
    }

    /**
     * Atomically deletes the jti. Returns false if it was already gone —
     * either expired or a reuse of a rotated token.
     */
    async consumeRefreshToken(jti: string, userId: string): Promise<boolean> {
        const deleted = await this.redis.del(REFRESH_KEY(jti));
        await this.redis.srem(USER_TOKENS_KEY(userId), jti);
        return deleted === 1;
    }

    async revokeAllUserTokens(userId: string) {
        const jtis = await this.redis.smembers(USER_TOKENS_KEY(userId));
        const keys = jtis.map(REFRESH_KEY);
        keys.push(USER_TOKENS_KEY(userId));
        await this.redis.del(...keys);
    }
}
