import { redisClient } from "../config/redis-client";
import { pgdb, pgSchema } from "../db";

// Marks a user as active today for DAU/WAU. Deduped in Redis (SET NX) so the
// DB is written at most once per user per day. Best-effort: analytics must
// never block or fail a real request.
export async function recordUserActivity(userId: string): Promise<void> {
    try {
        const day = new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
        const set = await redisClient.set(
            `activity:${userId}:${day}`,
            "1",
            "EX",
            172_800,
            "NX"
        );
        if (set !== "OK") return; // already recorded today
        await pgdb
            .insert(pgSchema.userActivityTable)
            .values({ userId, day })
            .onConflictDoNothing();
    } catch {
        // swallow — never surface analytics errors to the caller
    }
}
