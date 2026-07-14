import { pgTable, pgEnum, index } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// Every notifiable event. Kept broad up front so later phases (orders,
// disputes, reviews, reports) don't have to alter the enum. `data` on each
// notification row carries the ids needed to build a deep link.
export const notificationTypeEnum = pgEnum("notification_type", [
    "welcome",
    "outbid",
    "ending_soon",
    "auction_won",
    "auction_lost",
    "listing_approved",
    "listing_rejected",
    "seller_approved",
    "seller_rejected",
    "new_message",
    "dispute_update",
    "payment_status_changed",
    "order_placed",
    "review_received",
    "report_update"
]);

// DB-backed in-app notifications. A matching Socket.IO push (`notification:new`)
// is emitted to the user's private room when the row is created; email is a
// separate, queued channel via `emailOutboxTable`.
export const notificationsTable = pgTable(
    "notifications",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        userId: t
            .varchar("user_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        type: notificationTypeEnum("type").notNull(),
        title: t.varchar("title", { length: 160 }).notNull(),
        body: t.varchar("body", { length: 500 }).notNull(),
        // deep-link context, e.g. { listingId, orderId, url }
        data: t.jsonb("data"),
        readAt: t.timestamp("read_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        index("notifications_user_idx").on(t.userId, t.createdAt),
        index("notifications_user_unread_idx").on(t.userId, t.readAt)
    ]
);

// One row per user; absence means "all defaults" (in-app + email on).
// `emailEnabled` is the master email switch; the muted arrays hold the
// event types the user has silenced per channel. Critical events
// (see CRITICAL_NOTIFICATIONS in the service) ignore these.
export const notificationPreferencesTable = pgTable(
    "notification_preferences",
    (t) => ({
        userId: t
            .varchar("user_id")
            .primaryKey()
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        emailEnabled: t.boolean("email_enabled").default(true).notNull(),
        mutedInApp: t
            .jsonb("muted_in_app")
            .$type<string[]>()
            .default([])
            .notNull(),
        mutedEmail: t
            .jsonb("muted_email")
            .$type<string[]>()
            .default([])
            .notNull(),
        updatedAt: t.timestamp("updated_at").defaultNow().notNull()
    })
);

export const emailOutboxStatusEnum = pgEnum("email_outbox_status", [
    "pending",
    "sent",
    "failed"
]);

// Durable email queue drained by the outbox worker. Kept here (not Redis)
// so a restart never drops a queued message and failures stay auditable.
export const emailOutboxTable = pgTable(
    "email_outbox",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        toEmail: t.varchar("to_email", { length: 320 }).notNull(),
        toUserId: t
            .varchar("to_user_id")
            .references(() => usersTable.id, { onDelete: "set null" }),
        subject: t.varchar("subject", { length: 255 }).notNull(),
        html: t.text("html").notNull(),
        text: t.text("text"),
        status: emailOutboxStatusEnum("status").default("pending").notNull(),
        attempts: t.integer("attempts").default(0).notNull(),
        lastError: t.varchar("last_error", { length: 1000 }),
        sentAt: t.timestamp("sent_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull(),
        updatedAt: t.timestamp("updated_at").defaultNow().notNull()
    }),
    (t) => [index("email_outbox_status_idx").on(t.status, t.createdAt)]
);
