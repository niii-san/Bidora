import { pgSchema } from "../../db";

export type ListingRow = typeof pgSchema.listingsTable.$inferSelect;
export type ListingImageRow =
    typeof pgSchema.listingImagesTable.$inferSelect;
export type UserRow = typeof pgSchema.usersTable.$inferSelect;
export type CategoryRow = typeof pgSchema.categoriesTable.$inferSelect;

/** A listing joined with its seller and (optional) category. */
export interface JoinedListingRow {
    listing: ListingRow;
    seller: UserRow;
    category: CategoryRow | null;
}

export type ListingCondition = NonNullable<ListingRow["condition"]>;
export type ListingStatus = ListingRow["status"];
export type ShippingMethod = NonNullable<ListingRow["shippingMethod"]>;
export type ShippingPayer = NonNullable<ListingRow["shippingPayer"]>;

export const LISTING_CONDITIONS: ListingCondition[] = [
    "new",
    "like_new",
    "used_good",
    "used_fair",
    "for_parts"
];
export const LISTING_STATUSES: ListingStatus[] = [
    "draft",
    "pending_review",
    "rejected",
    "scheduled",
    "active",
    "ended",
    "sold",
    "cancelled"
];
export const SHIPPING_METHODS: ShippingMethod[] = [
    "pickup",
    "courier",
    "pickup_or_courier"
];
export const SHIPPING_PAYERS: ShippingPayer[] = ["buyer", "seller"];

/** Fields a seller may set on a draft/edit. All optional — drafts can be
 * incomplete; completeness is enforced at publish time. */
export interface ListingInput {
    title?: string;
    description?: string | null;
    categoryId?: string | null;
    condition?: ListingCondition | null;
    startingPrice?: number | null;
    reservePrice?: number | null;
    buyNowPrice?: number | null;
    durationHours?: number | null;
    scheduledStartAt?: Date | null;
    antiSnipeWindowSecs?: number | null;
    antiSnipeExtensionSecs?: number | null;
    location?: string | null;
    shippingMethod?: ShippingMethod | null;
    shippingPayer?: ShippingPayer | null;
    shippingCost?: number | null;
}

export interface ListingImageView {
    id: string;
    url: string;
    thumbnailUrl: string;
    sortOrder: number;
}

export interface SellerCard {
    id: string;
    fullName: string;
    avatarUrl: string | null;
    location: string | null;
    sellerVerified: boolean;
    ratingAverage: number | null;
    ratingCount: number;
    completedTransactionCount: number;
}

/** Public shape — reservePrice itself is never exposed. */
export interface PublicListing {
    id: string;
    title: string;
    description: string | null;
    category: { id: string; name: string; slug: string } | null;
    condition: ListingCondition | null;
    startingPrice: number | null;
    currentPrice: number | null;
    buyNowPrice: number | null;
    hasReserve: boolean;
    reserveMet: boolean | null;
    bidCount: number;
    status: ListingStatus;
    scheduledStartAt: Date | null;
    startedAt: Date | null;
    endsAt: Date | null;
    antiSnipeWindowSecs: number | null;
    antiSnipeExtensionSecs: number | null;
    location: string | null;
    shippingMethod: ShippingMethod | null;
    shippingPayer: ShippingPayer | null;
    shippingCost: number | null;
    images: ListingImageView[];
    seller: SellerCard;
    /** whether the viewer watches this listing; null when anonymous */
    watched: boolean | null;
    createdAt: Date;
}

/** The seller's own view — includes the hidden reserve and moderation
 * feedback. */
export interface OwnerListing extends PublicListing {
    reservePrice: number | null;
    durationHours: number | null;
    rejectionReason: string | null;
}

export type ListingSort =
    | "newest"
    | "ending_soon"
    | "price_asc"
    | "price_desc"
    | "most_bids"
    | "relevance";

/** Publicly browsable auction states (never drafts / in-review / rejected). */
export type BrowseStatus = "active" | "ended" | "sold";
export const BROWSE_STATUSES: BrowseStatus[] = ["active", "ended", "sold"];

export interface BrowseListingsQuery {
    page: number;
    limit: number;
    categoryIds?: string[];
    condition?: ListingCondition;
    minPrice?: number;
    maxPrice?: number;
    location?: string;
    statuses?: BrowseStatus[];
    search?: string;
    sort: ListingSort;
}
