import { pgTable, pgEnum, index } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const reportTargetEnum = pgEnum("report_target", ["listing", "user"]);

export const reportReasonEnum = pgEnum("report_reason", [
    "prohibited_item",
    "counterfeit",
    "fraud_scam",
    "inappropriate",
    "spam",
    "harassment",
    "other"
]);

export const reportStatusEnum = pgEnum("report_status", [
    "open",
    "reviewing",
    "resolved",
    "dismissed"
]);

// A user-filed report against a listing or another user. Polymorphic target
// (targetType + targetId) — the moderation queue resolves them.
export const reportsTable = pgTable(
    "reports",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        reporterId: t
            .varchar("reporter_id")
            .notNull()
            .references(() => usersTable.id, { onDelete: "cascade" }),
        targetType: reportTargetEnum("target_type").notNull(),
        targetId: t.varchar("target_id").notNull(),
        reason: reportReasonEnum("reason").notNull(),
        details: t.varchar("details", { length: 1000 }),
        status: reportStatusEnum("status").default("open").notNull(),
        resolutionNote: t.varchar("resolution_note", { length: 500 }),
        resolvedBy: t
            .varchar("resolved_by")
            .references(() => usersTable.id),
        resolvedAt: t.timestamp("resolved_at"),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    }),
    (t) => [
        index("reports_status_idx").on(t.status, t.createdAt),
        index("reports_target_idx").on(t.targetType, t.targetId)
    ]
);
