import { pgTable, date, index, primaryKey } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// One row per user per active day — the basis for DAU/WAU. Written at most
// once per user per day (deduped in Redis before the insert).
export const userActivityTable = pgTable(
    "user_activity",
    (t) => ({
        userId: t
            .varchar("user_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        day: date("day").notNull(),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        primaryKey({ columns: [t.userId, t.day] }),
        index("user_activity_day_idx").on(t.day)
    ]
);
