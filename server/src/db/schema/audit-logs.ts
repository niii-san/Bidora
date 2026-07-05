import { pgTable, index } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

// Append-only record of sensitive staff actions (e.g. bid retraction).
export const auditLogsTable = pgTable(
    "audit_logs",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        actorId: t
            .varchar("actor_id")
            .notNull()
            .references(() => usersTable.id),
        // dotted verb, e.g. "bid.retract"
        action: t.varchar("action", { length: 80 }).notNull(),
        targetType: t.varchar("target_type", { length: 40 }).notNull(),
        targetId: t.varchar("target_id").notNull(),
        details: t.jsonb("details"),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [index("audit_logs_target_idx").on(t.targetType, t.targetId)]
);
