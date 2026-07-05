import { pgTable, index, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { listingsTable } from "./listings";

// A user's saved auctions. One row per (user, listing); the unique index
// makes watch/unwatch idempotent and powers the per-listing watcher count.
export const watchlistsTable = pgTable(
    "watchlists",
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
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        uniqueIndex("watchlists_user_listing_idx").on(t.userId, t.listingId),
        index("watchlists_listing_idx").on(t.listingId),
        index("watchlists_user_idx").on(t.userId, t.createdAt)
    ]
);
