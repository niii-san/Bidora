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
    // whole-percent cut the platform takes from each settled sale (0–100),
    // deducted from the seller's payout at escrow release
    platformFeePercent: t
        .integer("platform_fee_percent")
        .default(0)
        .notNull(),
    // defaults applied to a listing's anti-snipe config at publish when it
    // doesn't set its own (null = anti-snipe off by default)
    defaultAntiSnipeWindowSecs: t.integer("default_anti_snipe_window_secs"),
    defaultAntiSnipeExtensionSecs: t.integer(
        "default_anti_snipe_extension_secs"
    ),
    updatedAt: t.timestamp("updated_at").defaultNow().notNull()
}));
