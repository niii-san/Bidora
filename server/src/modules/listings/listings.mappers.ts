import { avatarUrlFor } from "../../utils";
import {
    ListingImageRow,
    ListingImageView,
    ListingRow,
    OwnerListing,
    PublicListing,
    SellerCard,
    UserRow
} from "./listings.types";

export type CategoryRowLite = {
    id: string;
    name: string;
    slug: string;
} | null;

export function imageViews(images: ListingImageRow[]): ListingImageView[] {
    return images.map((image) => ({
        id: image.id,
        url: `/static/images/listings/${image.imagePath}`,
        thumbnailUrl: `/static/images/listings/${image.thumbnailPath}`,
        sortOrder: image.sortOrder
    }));
}

export function sellerCard(user: UserRow): SellerCard {
    return {
        id: user.id,
        fullName: user.fullName,
        avatarUrl: avatarUrlFor(user.avatarPath),
        location: user.location,
        sellerVerified: user.sellerVerifiedAt !== null,
        ratingAverage:
            user.ratingCount > 0
                ? Math.round((user.ratingSum / user.ratingCount) * 10) / 10
                : null,
        ratingCount: user.ratingCount,
        completedTransactionCount: user.completedTransactionCount
    };
}

export function toPublicListing(
    listing: ListingRow,
    images: ListingImageRow[],
    seller: UserRow,
    category: CategoryRowLite,
    watched?: boolean
): PublicListing {
    return {
        id: listing.id,
        title: listing.title,
        description: listing.description,
        category: category
            ? { id: category.id, name: category.name, slug: category.slug }
            : null,
        condition: listing.condition,
        startingPrice: listing.startingPrice,
        currentPrice: listing.currentPrice,
        buyNowPrice: listing.buyNowPrice,
        hasReserve: listing.reservePrice !== null,
        reserveMet:
            listing.reservePrice !== null && listing.currentPrice !== null
                ? listing.currentPrice >= listing.reservePrice
                : null,
        bidCount: listing.bidCount,
        status: listing.status,
        scheduledStartAt: listing.scheduledStartAt,
        startedAt: listing.startedAt,
        endsAt: listing.endsAt,
        antiSnipeWindowSecs: listing.antiSnipeWindowSecs,
        antiSnipeExtensionSecs: listing.antiSnipeExtensionSecs,
        location: listing.location,
        shippingMethod: listing.shippingMethod,
        shippingPayer: listing.shippingPayer,
        shippingCost: listing.shippingCost,
        images: imageViews(images),
        seller: sellerCard(seller),
        watched: watched ?? null,
        createdAt: listing.createdAt
    };
}

export function toOwnerListing(
    listing: ListingRow,
    images: ListingImageRow[],
    seller: UserRow,
    category: CategoryRowLite
): OwnerListing {
    return {
        ...toPublicListing(listing, images, seller, category),
        reservePrice: listing.reservePrice,
        durationHours: listing.durationHours,
        rejectionReason: listing.rejectionReason
    };
}

/** Groups image rows by their listing id, preserving query order. */
export function groupImagesByListing(
    images: ListingImageRow[]
): Map<string, ListingImageRow[]> {
    const byListing = new Map<string, ListingImageRow[]>();
    for (const image of images) {
        const bucket = byListing.get(image.listingId) ?? [];
        bucket.push(image);
        byListing.set(image.listingId, bucket);
    }
    return byListing;
}
