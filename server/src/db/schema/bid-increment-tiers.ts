import { pgTable } from "drizzle-orm/pg-core";

// Bid increment ladder, e.g. price < 1000 → +50, < 10000 → +200.
// Prices are integer NPR. upToAmount = null is the catch-all top tier.
export const bidIncrementTiersTable = pgTable(
    "bid_increment_tiers",
    (t) => ({
        id: t.varchar().primaryKey().notNull(),
        upToAmount: t.integer("up_to_amount"),
        increment: t.integer("increment").notNull(),
        createdAt: t.timestamp("created_at").defaultNow().notNull()
    })
);
