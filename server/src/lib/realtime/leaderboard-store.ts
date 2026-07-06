import { redisClient } from "../../config/redis-client";
import { RtLeaderboardEntry } from "./events";

// The live top-N leaderboard is backed by a Redis sorted set (member =
// per-listing masked alias, score = highest visible amount). A companion
// JSON key carries the richer fields (isLeading, lastBidAt) so a socket
// joining mid-auction gets a full snapshot without hitting Postgres.
const TTL_SECONDS = 60 * 60 * 24;

const zsetKey = (listingId: string) => `auction:${listingId}:board`;
const jsonKey = (listingId: string) => `auction:${listingId}:board:json`;

export async function storeLeaderboard(
    listingId: string,
    entries: RtLeaderboardEntry[]
): Promise<void> {
    const zkey = zsetKey(listingId);
    const pipeline = redisClient.multi();
    pipeline.del(zkey);
    if (entries.length > 0) {
        const members: (string | number)[] = [];
        for (const entry of entries) {
            members.push(entry.amount, entry.bidderAlias);
        }
        pipeline.zadd(zkey, ...members);
    }
    pipeline.expire(zkey, TTL_SECONDS);
    pipeline.set(jsonKey(listingId), JSON.stringify(entries), "EX", TTL_SECONDS);
    await pipeline.exec();
}

/** Top-N entries, ranked by the sorted set and enriched from the JSON key. */
export async function readLeaderboard(
    listingId: string,
    limit: number
): Promise<RtLeaderboardEntry[]> {
    const aliases = await redisClient.zrevrange(
        zsetKey(listingId),
        0,
        limit - 1
    );
    if (aliases.length === 0) return [];

    const raw = await redisClient.get(jsonKey(listingId));
    const byAlias = new Map<string, RtLeaderboardEntry>();
    if (raw) {
        try {
            for (const entry of JSON.parse(raw) as RtLeaderboardEntry[]) {
                byAlias.set(entry.bidderAlias, entry);
            }
        } catch {
            // corrupt cache — fall back to bare alias/amount below
        }
    }

    return aliases.map(
        (alias) =>
            byAlias.get(alias) ?? {
                bidderAlias: alias,
                amount: 0,
                isLeading: false,
                lastBidAt: null
            }
    );
}
