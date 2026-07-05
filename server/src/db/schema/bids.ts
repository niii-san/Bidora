import { pgTable, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { listingsTable } from "./listings";

export const bidStatusEnum = pgEnum("bid_status", ["active", "retracted"]);

// One row per visible entry in a listing's bid history. User-placed rows
// carry the bidder's private proxy ceiling (maxAmount); rows the proxy
// engine placed on a bidder's behalf are flagged isAuto and carry none.
// Rows are never deleted while the listing lives — retraction voids them.
export const bidsTable = pgTable(
    "bids",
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
        // per-listing event counter — createdAt alone can't order a proxy
        // auto-raise against the bid that triggered it
        seq: t.integer("seq").notNull(),
        // what the public history shows at this point of the auction
        amount: t.integer("amount").notNull(),
        // private proxy ceiling — only ever exposed to the bidder themself
        // and staff; null on isAuto rows
        maxAmount: t.integer("max_amount"),
        isAuto: t.boolean("is_auto").default(false).notNull(),
        status: bidStatusEnum("status").default("active").notNull(),
        retractedAt: t.timestamp("retracted_at"),
        retractedBy: t
            .varchar("retracted_by")
            .references(() => usersTable.id),
        retractionReason: t.varchar("retraction_reason", { length: 500 }),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        uniqueIndex("bids_listing_seq_idx").on(t.listingId, t.seq),
        index("bids_bidder_idx").on(t.bidderId)
    ]
);
