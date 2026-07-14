import { pgTable, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { ordersTable } from "./orders";

export const disputeReasonEnum = pgEnum("dispute_reason", [
    "item_not_received",
    "not_as_described",
    "payment_issue",
    "other"
]);

export const disputeStatusEnum = pgEnum("dispute_status", [
    "open",
    "under_review",
    "resolved",
    "rejected"
]);

// A dispute raised by the buyer or seller on an order; an admin mediates and
// tracks its status. One dispute per order.
export const disputesTable = pgTable(
    "disputes",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        orderId: t
            .varchar("order_id")
            .notNull()
            .references(() => ordersTable.id, { onDelete: "cascade" }),
        openedBy: t
            .varchar("opened_by")
            .notNull()
            .references(() => usersTable.id),
        reason: disputeReasonEnum("reason").notNull(),
        details: t.varchar("details", { length: 2000 }).notNull(),
        status: disputeStatusEnum("status").default("open").notNull(),
        resolutionNote: t.varchar("resolution_note", { length: 1000 }),
        resolvedBy: t
            .varchar("resolved_by")
            .references(() => usersTable.id),
        resolvedAt: t.timestamp("resolved_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull(),
        updatedAt: t.timestamp("updated_at").defaultNow().notNull()
    }),
    (t) => [
        uniqueIndex("disputes_order_idx").on(t.orderId),
        index("disputes_status_idx").on(t.status, t.createdAt)
    ]
);
