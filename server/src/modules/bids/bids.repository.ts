import { and, asc, count, desc, eq, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { DrizzleDB, PgSchemaType } from "../../db";
import { BidRow, DbClient } from "./bids.types";

export class BidsRepository {
    constructor(
        private readonly db: DrizzleDB,
        private readonly schema: PgSchemaType
    ) {}

    /** All bid mutations run inside one of these — the listing row lock
     * taken by getListingForUpdate serializes an auction's bids. */
    transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
        return this.db.transaction(fn);
    }

    async getListingForUpdate(listingId: string, tx: DbClient) {
        const [listing] = await tx
            .select()
            .from(this.schema.listingsTable)
            .where(eq(this.schema.listingsTable.id, listingId))
            .limit(1)
            .for("update");
        return listing ?? null;
    }

    async getListingById(listingId: string) {
        const [listing] = await this.db
            .select()
            .from(this.schema.listingsTable)
            .where(eq(this.schema.listingsTable.id, listingId))
            .limit(1);
        return listing ?? null;
    }

    async getUserById(userId: string, client: DbClient = this.db) {
        const [user] = await client
            .select()
            .from(this.schema.usersTable)
            .where(eq(this.schema.usersTable.id, userId))
            .limit(1);
        return user ?? null;
    }

    // ---- bids ----

    async getBidById(bidId: string, client: DbClient = this.db) {
        const [bid] = await client
            .select()
            .from(this.schema.bidsTable)
            .where(eq(this.schema.bidsTable.id, bidId))
            .limit(1);
        return bid ?? null;
    }

    /** The bidder's private proxy ceiling on a listing (their highest
     * active submission), or null if they have none. */
    async getEffectiveMax(
        listingId: string,
        bidderId: string,
        client: DbClient = this.db
    ): Promise<number | null> {
        const bids = this.schema.bidsTable;
        const [row] = await client
            .select({ value: sql<number | null>`max(${bids.maxAmount})` })
            .from(bids)
            .where(
                and(
                    eq(bids.listingId, listingId),
                    eq(bids.bidderId, bidderId),
                    eq(bids.status, "active"),
                    eq(bids.isAuto, false)
                )
            );
        return row?.value === null || row?.value === undefined
            ? null
            : Number(row.value);
    }

    async getNextSeq(
        listingId: string,
        client: DbClient = this.db
    ): Promise<number> {
        const bids = this.schema.bidsTable;
        const [row] = await client
            .select({ value: sql<number>`coalesce(max(${bids.seq}), 0)` })
            .from(bids)
            .where(eq(bids.listingId, listingId));
        return Number(row?.value ?? 0) + 1;
    }

    async insertBids(
        rows: {
            id: string;
            listingId: string;
            bidderId: string;
            seq: number;
            amount: number;
            maxAmount: number | null;
            isAuto: boolean;
            createdAt: Date;
        }[],
        client: DbClient = this.db
    ) {
        if (rows.length === 0) return;
        await client.insert(this.schema.bidsTable).values(rows);
    }

    /** Every standing bid event of a listing, auction order. The
     * leaderboard is aggregated from these in the service so timestamp
     * values go through the column's UTC mapping. */
    async listActiveBids(listingId: string): Promise<BidRow[]> {
        const bids = this.schema.bidsTable;
        return this.db
            .select()
            .from(bids)
            .where(
                and(
                    eq(bids.listingId, listingId),
                    eq(bids.status, "active")
                )
            )
            .orderBy(asc(bids.seq))
            .limit(2000);
    }

    /** Staff history: every row (incl. retracted) with the real bidder. */
    async listAllBidsWithBidders(
        listingId: string,
        page: number,
        limit: number
    ) {
        const bids = this.schema.bidsTable;
        const users = this.schema.usersTable;
        const filter = eq(bids.listingId, listingId);

        const rows = await this.db
            .select({ bid: bids, bidder: users })
            .from(bids)
            .innerJoin(users, eq(bids.bidderId, users.id))
            .where(filter)
            .orderBy(desc(bids.createdAt), desc(bids.seq))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(bids)
            .where(filter);

        return { rows, total };
    }

    async countDistinctBidders(
        listingId: string,
        client: DbClient = this.db
    ): Promise<number> {
        const bids = this.schema.bidsTable;
        const [row] = await client
            .select({
                value: sql<number>`count(distinct ${bids.bidderId})`
            })
            .from(bids)
            .where(
                and(
                    eq(bids.listingId, listingId),
                    eq(bids.status, "active")
                )
            );
        return Number(row?.value ?? 0);
    }

    /** Distinct users who have bid on a listing (for ending-soon / result
     * fan-out). Includes retracted bidders' history is irrelevant here — only
     * active submissions count as "participating". */
    async getDistinctBidderIds(
        listingId: string,
        client: DbClient = this.db
    ): Promise<string[]> {
        const bids = this.schema.bidsTable;
        const rows = await client
            .selectDistinct({ bidderId: bids.bidderId })
            .from(bids)
            .where(
                and(
                    eq(bids.listingId, listingId),
                    eq(bids.status, "active"),
                    eq(bids.isAuto, false)
                )
            );
        return rows.map((row) => row.bidderId);
    }

    /** User-placed submissions still standing, in auction order — the
     * replay input after a retraction. */
    async listActiveSubmissions(
        listingId: string,
        tx: DbClient
    ): Promise<BidRow[]> {
        const bids = this.schema.bidsTable;
        return tx
            .select()
            .from(bids)
            .where(
                and(
                    eq(bids.listingId, listingId),
                    eq(bids.status, "active"),
                    eq(bids.isAuto, false)
                )
            )
            .orderBy(asc(bids.seq));
    }

    async markBidRetracted(
        bidId: string,
        retractedBy: string,
        reason: string,
        tx: DbClient
    ) {
        await tx
            .update(this.schema.bidsTable)
            .set({
                status: "retracted",
                retractedAt: new Date(),
                retractedBy,
                retractionReason: reason
            })
            .where(eq(this.schema.bidsTable.id, bidId));
    }

    /** Auto rows are derived state — the replay deletes and regenerates
     * them. */
    async deleteActiveAutoBids(listingId: string, tx: DbClient) {
        const bids = this.schema.bidsTable;
        await tx
            .delete(bids)
            .where(
                and(
                    eq(bids.listingId, listingId),
                    eq(bids.status, "active"),
                    eq(bids.isAuto, true)
                )
            );
    }

    async updateBidPosition(
        bidId: string,
        amount: number,
        seq: number,
        tx: DbClient
    ) {
        await tx
            .update(this.schema.bidsTable)
            .set({ amount, seq })
            .where(eq(this.schema.bidsTable.id, bidId));
    }

    async updateListingAuctionState(
        listingId: string,
        changes: {
            currentPrice: number;
            bidCount: number;
            leadingBidderId: string | null;
            endsAt?: Date | null;
        },
        tx: DbClient
    ) {
        await tx
            .update(this.schema.listingsTable)
            .set({ ...changes, updatedAt: new Date() })
            .where(eq(this.schema.listingsTable.id, listingId));
    }

    // ---- finalization ----

    async listDueActiveListingIds(): Promise<string[]> {
        const listings = this.schema.listingsTable;
        const rows = await this.db
            .select({ id: listings.id })
            .from(listings)
            .where(
                and(
                    eq(listings.status, "active"),
                    // parameterized Date — SQL now() would compare in the
                    // DB server's timezone against these UTC-wall columns
                    lte(listings.endsAt, new Date())
                )
            );
        return rows.map((row) => row.id);
    }

    async setListingStatus(
        listingId: string,
        status: "sold" | "ended" | "cancelled",
        tx: DbClient
    ) {
        await tx
            .update(this.schema.listingsTable)
            .set({ status, updatedAt: new Date() })
            .where(eq(this.schema.listingsTable.id, listingId));
    }

    // ---- audit ----

    async insertAuditLog(
        row: {
            id: string;
            actorId: string;
            action: string;
            targetType: string;
            targetId: string;
            details: Record<string, unknown>;
        },
        client: DbClient = this.db
    ) {
        await client.insert(this.schema.auditLogsTable).values(row);
    }

    // ---- shill soft-flags ----

    /** Deduped per (listing, bidder, reason) — a repeat bid is a no-op. */
    async insertBidFlag(flag: {
        id: string;
        listingId: string;
        bidderId: string;
        sellerId: string;
        reason: "shared_ip";
    }) {
        const flags = this.schema.bidFlagsTable;
        await this.db
            .insert(flags)
            .values(flag)
            .onConflictDoNothing({
                target: [flags.listingId, flags.bidderId, flags.reason]
            });
    }

    async listBidFlags(
        status: "open" | "reviewed" | undefined,
        page: number,
        limit: number
    ) {
        const flags = this.schema.bidFlagsTable;
        const listings = this.schema.listingsTable;
        const bidder = alias(this.schema.usersTable, "flag_bidder");
        const seller = alias(this.schema.usersTable, "flag_seller");
        const where = status ? eq(flags.status, status) : undefined;

        const rows = await this.db
            .select({
                flag: flags,
                listingTitle: listings.title,
                bidderName: bidder.fullName,
                sellerName: seller.fullName
            })
            .from(flags)
            .innerJoin(listings, eq(listings.id, flags.listingId))
            .innerJoin(bidder, eq(bidder.id, flags.bidderId))
            .innerJoin(seller, eq(seller.id, flags.sellerId))
            .where(where)
            .orderBy(desc(flags.createdAt))
            .limit(limit)
            .offset((page - 1) * limit);

        const [{ total }] = await this.db
            .select({ total: count() })
            .from(flags)
            .where(where);

        return { rows, total };
    }

    async reviewBidFlag(id: string, reviewedBy: string) {
        const flags = this.schema.bidFlagsTable;
        const [row] = await this.db
            .update(flags)
            .set({ status: "reviewed", reviewedBy, reviewedAt: new Date() })
            .where(eq(flags.id, id))
            .returning();
        return row;
    }
}
