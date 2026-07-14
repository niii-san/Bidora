import { pgTable, pgEnum, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { ordersTable } from "./orders";

export const reviewAuthorRoleEnum = pgEnum("review_author_role", [
    "buyer",
    "seller"
]);

// One review per party per order — a buyer reviews the seller and vice
// versa. Only writable once the order is completed (see ReviewsService).
export const reviewsTable = pgTable(
    "reviews",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        orderId: t
            .varchar("order_id")
            .notNull()
            .references(() => ordersTable.id, { onDelete: "cascade" }),
        authorId: t
            .varchar("author_id")
            .notNull()
            .references(() => usersTable.id),
        subjectId: t
            .varchar("subject_id")
            .notNull()
            .references(() => usersTable.id),
        authorRole: reviewAuthorRoleEnum("author_role").notNull(),
        rating: t.integer("rating").notNull(),
        comment: t.varchar("comment", { length: 1000 }),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        uniqueIndex("reviews_order_author_idx").on(t.orderId, t.authorId),
        index("reviews_subject_idx").on(t.subjectId, t.createdAt)
    ]
);
