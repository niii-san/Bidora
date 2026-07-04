import { pgTable } from "drizzle-orm/pg-core";

// Single-row table (id is always 1) — typed columns instead of a
// key/value blob so settings are validated by the schema
export const platformSettingsTable = pgTable("platform_settings", (t) => ({
    id: t.integer().primaryKey().notNull(),
    // when on, new listings enter a pending_review queue before going live
    preModerationEnabled: t
        .boolean("pre_moderation_enabled")
        .default(false)
        .notNull(),
    updatedAt: t.timestamp("updated_at").defaultNow().notNull()
}));
