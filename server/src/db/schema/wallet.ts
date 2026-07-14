import { pgTable, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { listingsTable } from "./listings";

export const walletTransactionTypeEnum = pgEnum("wallet_transaction_type", [
    "admin_credit",
    "admin_debit",
    "bid_capture",
    "escrow_release",
    "escrow_refund",
    "platform_fee"
]);

// Append-only ledger of every balance change (holds don't change the
// balance and are therefore not ledger entries).
export const walletTransactionsTable = pgTable(
    "wallet_transactions",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        userId: t
            .varchar("user_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        type: walletTransactionTypeEnum("type").notNull(),
        // always positive — the type carries the direction
        amount: t.integer("amount").notNull(),
        balanceAfter: t.integer("balance_after").notNull(),
        note: t.varchar("note", { length: 500 }),
        listingId: t
            .varchar("listing_id")
            .references(() => listingsTable.id, { onDelete: "set null" }),
        // staff member for manual credits/debits and escrow decisions
        actorId: t
            .varchar("actor_id")
            .references(() => usersTable.id),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [index("wallet_tx_user_idx").on(t.userId, t.createdAt)]
);

// The leading bidder's locked funds — exactly one hold per live auction.
// Mutated only inside the bid/finalize transactions that hold the
// listing's row lock.
export const walletHoldsTable = pgTable(
    "wallet_holds",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        userId: t
            .varchar("user_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        listingId: t
            .varchar("listing_id")
            .notNull()
            .references(() => listingsTable.id, { onDelete: "cascade" }),
        amount: t.integer("amount").notNull(),
        createdAt: t.timestamp("created_at").defaultNow().notNull(),
        updatedAt: t.timestamp("updated_at").defaultNow().notNull()
    }),
    (t) => [
        uniqueIndex("wallet_holds_listing_idx").on(t.listingId),
        index("wallet_holds_user_idx").on(t.userId)
    ]
);

export const escrowStatusEnum = pgEnum("escrow_status", [
    "held",
    "released",
    "refunded"
]);

// Winner's payment parked with the platform at auction end; an admin
// releases it to the seller or refunds the buyer once delivery settles.
export const escrowsTable = pgTable(
    "escrows",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        listingId: t
            .varchar("listing_id")
            .notNull()
            .references(() => listingsTable.id, { onDelete: "restrict" }),
        buyerId: t
            .varchar("buyer_id")
            .notNull()
            .references(() => usersTable.id),
        sellerId: t
            .varchar("seller_id")
            .notNull()
            .references(() => usersTable.id),
        amount: t.integer("amount").notNull(),
        status: escrowStatusEnum("status").default("held").notNull(),
        resolvedBy: t
            .varchar("resolved_by")
            .references(() => usersTable.id),
        resolvedAt: t.timestamp("resolved_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        uniqueIndex("escrows_listing_idx").on(t.listingId),
        index("escrows_status_idx").on(t.status)
    ]
);
