import { pgTable, pgEnum, index, customType } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./users";
import { categoriesTable } from "./categories";

// Postgres full-text search vector — drizzle has no native tsvector type.
const tsvector = customType<{ data: string }>({
    dataType() {
        return "tsvector";
    }
});

export const listingConditionEnum = pgEnum("listing_condition", [
    "new",
    "like_new",
    "used_good",
    "used_fair",
    "for_parts"
]);

export const listingStatusEnum = pgEnum("listing_status", [
    "draft",
    "pending_review",
    "rejected",
    "scheduled",
    "active",
    "ended",
    "sold",
    "cancelled"
]);

export const shippingMethodEnum = pgEnum("shipping_method", [
    "pickup",
    "courier",
    "pickup_or_courier"
]);

export const shippingPayerEnum = pgEnum("shipping_payer", [
    "buyer",
    "seller"
]);

// All prices are integer NPR (whole rupees). Fields that are required to
// publish are nullable so incomplete drafts can be saved.
export const listingsTable = pgTable("listings", (t) => ({
    id: t.varchar().primaryKey().notNull(),
    sellerId: t
        .varchar("seller_id")
        .notNull()
        .references(() => usersTable.id, { onDelete: "cascade" }),
    title: t.varchar("title", { length: 120 }).notNull(),
    description: t.text("description"),
    categoryId: t
        .varchar("category_id")
        .references(() => categoriesTable.id, { onDelete: "restrict" }),
    condition: listingConditionEnum("condition"),

    startingPrice: t.integer("starting_price"),
    // hidden reserve — never exposed in public responses
    reservePrice: t.integer("reserve_price"),
    buyNowPrice: t.integer("buy_now_price"),
    // set to startingPrice at activation, updated as bids come in
    currentPrice: t.integer("current_price"),
    bidCount: t.integer("bid_count").default(0).notNull(),
    // denormalized proxy-engine leader; the winner once the listing sells
    leadingBidderId: t
        .varchar("leading_bidder_id")
        .references(() => usersTable.id),

    status: listingStatusEnum("status").default("draft").notNull(),
    rejectionReason: t.varchar("rejection_reason", { length: 500 }),

    // auction timing: durationHours is fixed at publish; endsAt is computed
    // when the listing activates (immediately or at scheduledStartAt)
    durationHours: t.integer("duration_hours"),
    scheduledStartAt: t.timestamp("scheduled_start_at"),
    startedAt: t.timestamp("started_at"),
    endsAt: t.timestamp("ends_at"),

    // per-listing anti-sniping: a bid in the last windowSecs extends the
    // auction by extensionSecs; both null = disabled
    antiSnipeWindowSecs: t.integer("anti_snipe_window_secs"),
    antiSnipeExtensionSecs: t.integer("anti_snipe_extension_secs"),

    // set once the "ending soon" notification has fanned out to participants,
    // so the notifications scheduler never double-notifies a listing
    endingSoonNotifiedAt: t.timestamp("ending_soon_notified_at"),

    // hashed IP of the seller at draft creation — compared against bidders'
    // IPs to soft-flag possible shill bidding (never stored in the clear)
    creatorIpHash: t.varchar("creator_ip_hash", { length: 64 }),

    // detail-page view counter (seller analytics); bumped on public views
    viewCount: t.integer("view_count").default(0).notNull(),

    location: t.varchar("location", { length: 120 }),
    shippingMethod: shippingMethodEnum("shipping_method"),
    shippingPayer: shippingPayerEnum("shipping_payer"),
    shippingCost: t.integer("shipping_cost"),

    // generated full-text index: title weighted above description
    searchVector: tsvector("search_vector").generatedAlwaysAs(
        sql`setweight(to_tsvector('english', coalesce(title, '')), 'A') || setweight(to_tsvector('english', coalesce(description, '')), 'B')`
    ),

    createdAt: t.timestamp("created_at").defaultNow().notNull(),
    updatedAt: t.timestamp("updated_at").defaultNow().notNull()
}), (t) => [
    index("listings_search_idx").using("gin", t.searchVector),
    index("listings_status_ends_idx").on(t.status, t.endsAt),
    index("listings_category_idx").on(t.categoryId)
]);

export const listingImagesTable = pgTable("listing_images", (t) => ({
    id: t.varchar().primaryKey().notNull(),
    listingId: t
        .varchar("listing_id")
        .notNull()
        .references(() => listingsTable.id, { onDelete: "cascade" }),
    imagePath: t.varchar("image_path").notNull(),
    thumbnailPath: t.varchar("thumbnail_path").notNull(),
    sortOrder: t.integer("sort_order").default(0).notNull(),
    createdAt: t.timestamp("created_at").defaultNow().notNull()
}));
