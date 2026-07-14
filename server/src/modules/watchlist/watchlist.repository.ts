import { and, count, desc, eq, inArray } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";

export class WatchlistRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    /** Idempotent — a repeat watch is a no-op thanks to the unique index. */
    async add(id: string, userId: string, listingId: string) {
        await this.db
            .insert(this.schema.watchlistsTable)
            .values({ id, userId, listingId })
            .onConflictDoNothing({
                target: [
                    this.schema.watchlistsTable.userId,
                    this.schema.watchlistsTable.listingId
                ]
            });
    }

    async remove(userId: string, listingId: string) {
        await this.db
            .delete(this.schema.watchlistsTable)
            .where(
                and(
                    eq(this.schema.watchlistsTable.userId, userId),
                    eq(this.schema.watchlistsTable.listingId, listingId)
                )
            );
    }

    async isWatched(userId: string, listingId: string): Promise<boolean> {
        const [row] = await this.db
            .select({ id: this.schema.watchlistsTable.id })
            .from(this.schema.watchlistsTable)
            .where(
                and(
                    eq(this.schema.watchlistsTable.userId, userId),
                    eq(this.schema.watchlistsTable.listingId, listingId)
                )
            )
            .limit(1);
        return row !== undefined;
    }

    /** Every user watching a listing (for ending-soon fan-out). */
    async getWatcherIds(listingId: string): Promise<string[]> {
        const rows = await this.db
            .select({ userId: this.schema.watchlistsTable.userId })
            .from(this.schema.watchlistsTable)
            .where(eq(this.schema.watchlistsTable.listingId, listingId));
        return rows.map((row) => row.userId);
    }

    async watcherCount(listingId: string): Promise<number> {
        const [{ total }] = await this.db
            .select({ total: count() })
            .from(this.schema.watchlistsTable)
            .where(eq(this.schema.watchlistsTable.listingId, listingId));
        return total;
    }

    /** Which of the given listing ids this user watches (for annotation). */
    async watchedListingIds(
        userId: string,
        listingIds: string[]
    ): Promise<Set<string>> {
        if (listingIds.length === 0) return new Set();
        const rows = await this.db
            .select({ listingId: this.schema.watchlistsTable.listingId })
            .from(this.schema.watchlistsTable)
            .where(
                and(
                    eq(this.schema.watchlistsTable.userId, userId),
                    inArray(
                        this.schema.watchlistsTable.listingId,
                        listingIds
                    )
                )
            );
        return new Set(rows.map((row) => row.listingId));
    }

    /** The user's watched listing ids, newest-saved first, paginated. */
    async listWatchedIds(userId: string, page: number, limit: number) {
        const table = this.schema.watchlistsTable;
        const rows = await this.db
            .select({ listingId: table.listingId })
            .from(table)
            .where(eq(table.userId, userId))
            .orderBy(desc(table.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(table)
            .where(eq(table.userId, userId));

        return { ids: rows.map((row) => row.listingId), total };
    }
}
