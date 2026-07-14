import { pgTable, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { listingsTable } from "./listings";
import { escrowsTable } from "./wallet";

// Payment lifecycle. Mapped onto the wallet/escrow model: an order is born
// `paid` (the winner's funds are already captured into escrow at close),
// becomes `refunded` if the escrow is refunded to the buyer. `pending`/`failed`
// exist for a future external gateway but aren't used by the escrow flow.
export const orderPaymentStatusEnum = pgEnum("order_payment_status", [
    "pending",
    "paid",
    "failed",
    "refunded"
]);

export const orderShippingStatusEnum = pgEnum("order_shipping_status", [
    "not_shipped",
    "shipped",
    "delivered"
]);

// Transaction lifecycle. `completed` = escrow released to the seller (funds
// settled) — this is what unlocks two-way reviews. `cancelled` = refunded.
export const orderStatusEnum = pgEnum("order_status", [
    "active",
    "completed",
    "cancelled"
]);

// One order per sold listing, created atomically with the escrow at auction
// close (see WalletService.captureSale).
export const ordersTable = pgTable(
    "orders",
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
        escrowId: t
            .varchar("escrow_id")
            .references(() => escrowsTable.id, { onDelete: "set null" }),
        finalPrice: t.integer("final_price").notNull(),
        paymentStatus: orderPaymentStatusEnum("payment_status")
            .default("pending")
            .notNull(),
        shippingStatus: orderShippingStatusEnum("shipping_status")
            .default("not_shipped")
            .notNull(),
        status: orderStatusEnum("status").default("active").notNull(),
        // free-text carrier + tracking number the seller enters on ship
        trackingInfo: t.varchar("tracking_info", { length: 300 }),
        shippedAt: t.timestamp("shipped_at"),
        deliveredAt: t.timestamp("delivered_at"),
        completedAt: t.timestamp("completed_at"),
        cancelledAt: t.timestamp("cancelled_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull(),
        updatedAt: t.timestamp("updated_at").defaultNow().notNull()
    }),
    (t) => [
        uniqueIndex("orders_listing_idx").on(t.listingId),
        index("orders_buyer_idx").on(t.buyerId, t.createdAt),
        index("orders_seller_idx").on(t.sellerId, t.createdAt),
        index("orders_escrow_idx").on(t.escrowId)
    ]
);
