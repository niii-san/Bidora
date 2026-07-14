import { pgTable, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { listingsTable } from "./listings";

export const bidFlagReasonEnum = pgEnum("bid_flag_reason", ["shared_ip"]);

export const bidFlagStatusEnum = pgEnum("bid_flag_status", [
    "open",
    "reviewed"
]);

// A soft flag for possible shill bidding — raised (never auto-blocked) when a
// bidder shares an IP with the listing's seller. Shared campus/office networks
// make this noisy, so it's surfaced for manual review only.
export const bidFlagsTable = pgTable(
    "bid_flags",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        listingId: t
            .varchar("listing_id")
            .notNull()
            .references(() => listingsTable.id, { onDelete: "cascade" }),
        bidderId: t
            .varchar("bidder_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        sellerId: t
            .varchar("seller_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        reason: bidFlagReasonEnum("reason").notNull(),
        status: bidFlagStatusEnum("status").default("open").notNull(),
        reviewedBy: t
            .varchar("reviewed_by")
            .references(() => usersTable.id),
        reviewedAt: t.timestamp("reviewed_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        // one flag per bidder/listing/reason — dedup on repeat bids
        uniqueIndex("bid_flags_unique_idx").on(
            t.listingId,
            t.bidderId,
            t.reason
        ),
        index("bid_flags_status_idx").on(t.status, t.createdAt)
    ]
);
