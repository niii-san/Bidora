import { pgTable, index } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { listingsTable } from "./listings";
import { ordersTable } from "./orders";

// Private buyer↔seller thread scoped to one order.
export const orderMessagesTable = pgTable(
    "order_messages",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        orderId: t
            .varchar("order_id")
            .notNull()
            .references(() => ordersTable.id, { onDelete: "cascade" }),
        senderId: t
            .varchar("sender_id")
            .notNull()
            .references(() => usersTable.id),
        body: t.varchar("body", { length: 2000 }).notNull(),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [index("order_messages_order_idx").on(t.orderId, t.createdAt)]
);

// Public pre-bid Q&A on a listing: a shopper asks, the seller answers.
export const listingQuestionsTable = pgTable(
    "listing_questions",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        listingId: t
            .varchar("listing_id")
            .notNull()
            .references(() => listingsTable.id, { onDelete: "cascade" }),
        askerId: t
            .varchar("asker_id")
            .notNull()
            .references(() => usersTable.id),
        question: t.varchar("question", { length: 1000 }).notNull(),
        answer: t.varchar("answer", { length: 1000 }),
        answeredAt: t.timestamp("answered_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [index("listing_questions_listing_idx").on(t.listingId, t.createdAt)]
);
