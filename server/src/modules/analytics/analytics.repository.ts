import { count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { DrizzleDB, PgSchemaType } from "../../db";

export class AnalyticsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    // ---- seller ----

    async sellerListings(sellerId: string) {
        const listings = this.schema.listingsTable;
        return this.db
            .select({
                id: listings.id,
                title: listings.title,
                status: listings.status,
                views: listings.viewCount,
                bids: listings.bidCount,
                currentPrice: listings.currentPrice
            })
            .from(listings)
            .where(eq(listings.sellerId, sellerId))
            .orderBy(desc(listings.createdAt));
    }

    async watchCounts(listingIds: string[]): Promise<Map<string, number>> {
        if (listingIds.length === 0) return new Map();
        const watchlists = this.schema.watchlistsTable;
        const rows = await this.db
            .select({
                listingId: watchlists.listingId,
                total: count()
            })
            .from(watchlists)
            .where(inArray(watchlists.listingId, listingIds))
            .groupBy(watchlists.listingId);
        return new Map(rows.map((row) => [row.listingId, row.total]));
    }

    // ---- admin ----

    async gmv(): Promise<number> {
        const orders = this.schema.ordersTable;
        const [row] = await this.db
            .select({ total: sql<number>`coalesce(sum(${orders.finalPrice}), 0)` })
            .from(orders);
        return Number(row?.total ?? 0);
    }

    async activeAuctions(): Promise<number> {
        const listings = this.schema.listingsTable;
        const [row] = await this.db
            .select({ total: count() })
            .from(listings)
            .where(eq(listings.status, "active"));
        return row?.total ?? 0;
    }

    async totalUsers(): Promise<number> {
        const [row] = await this.db
            .select({ total: count() })
            .from(this.schema.usersTable);
        return row?.total ?? 0;
    }

    async totalOrders(): Promise<number> {
        const [row] = await this.db
            .select({ total: count() })
            .from(this.schema.ordersTable);
        return row?.total ?? 0;
    }

    async openDisputes(): Promise<number> {
        const disputes = this.schema.disputesTable;
        const [row] = await this.db
            .select({ total: count() })
            .from(disputes)
            .where(
                sql`${disputes.status} in ('open', 'under_review')`
            );
        return row?.total ?? 0;
    }

    async totalDisputes(): Promise<number> {
        const [row] = await this.db
            .select({ total: count() })
            .from(this.schema.disputesTable);
        return row?.total ?? 0;
    }

    /** Distinct users active on the given ISO day. */
    async activeUsersSince(fromDay: string): Promise<number> {
        const activity = this.schema.userActivityTable;
        const [row] = await this.db
            .select({
                total: sql<number>`count(distinct ${activity.userId})`
            })
            .from(activity)
            .where(gte(activity.day, fromDay));
        return Number(row?.total ?? 0);
    }

    async categoryPerformance() {
        const listings = this.schema.listingsTable;
        const categories = this.schema.categoriesTable;
        const rows = await this.db
            .select({
                name: sql<string>`coalesce(${categories.name}, 'Uncategorized')`,
                activeListings: sql<number>`count(*) filter (where ${listings.status} = 'active')`,
                sold: sql<number>`count(*) filter (where ${listings.status} = 'sold')`,
                gmv: sql<number>`coalesce(sum(${listings.currentPrice}) filter (where ${listings.status} = 'sold'), 0)`
            })
            .from(listings)
            .leftJoin(categories, eq(categories.id, listings.categoryId))
            .groupBy(sql`coalesce(${categories.name}, 'Uncategorized')`)
            .orderBy(
                desc(
                    sql`coalesce(sum(${listings.currentPrice}) filter (where ${listings.status} = 'sold'), 0)`
                )
            );
        return rows.map((row) => ({
            name: row.name,
            activeListings: Number(row.activeListings),
            sold: Number(row.sold),
            gmv: Number(row.gmv)
        }));
    }
}
