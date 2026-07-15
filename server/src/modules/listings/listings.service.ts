import { v4 } from "uuid";
import { ListingsRepository } from "./listings.repository";
import {
    BrowseListingsQuery,
    ListingImageRow,
    ListingImageView,
    ListingInput,
    ListingRow,
    ListingStatus,
    JoinedListingRow,
    OwnerListing,
    PublicListing
} from "./listings.types";
import {
    groupImagesByListing,
    imageViews,
    toOwnerListing,
    toPublicListing
} from "./listings.mappers";
import { WatchlistRepository } from "../watchlist/watchlist.repository";
import { CategoriesService } from "../categories/categories.service";
import { SettingsService } from "../settings/settings.service";
import { NotificationsService } from "../notifications/notifications.service";
import { HttpError } from "../../utils";
import { AppRequirements, ErrorCodes } from "../../constants";
import { AuthUser, ErrorDetail } from "../../types";
import {
    StorageDirs,
    deleteStoredFile,
    processAndStoreImage,
    resolveStoredFile
} from "../../lib";

// Statuses in which a listing has never been live and carries no bids
const PRE_LIVE_STATUSES: ListingStatus[] = [
    "draft",
    "rejected",
    "pending_review",
    "scheduled"
];

// Fields a seller may still change after the first bid lands
const SAFE_FIELDS_AFTER_BIDS: (keyof ListingInput)[] = ["description"];

function listingNotFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "Listing not found",
        []
    );
}

function conflictError(message: string) {
    return new HttpError(
        409,
        ErrorCodes.resource.alreadyExists.code,
        message,
        []
    );
}

function validationError(errors: ErrorDetail[], message?: string) {
    return new HttpError(
        400,
        ErrorCodes.input.invalid.code,
        message ?? "Input validations failed",
        errors
    );
}

function fieldError(field: string, message: string): ErrorDetail {
    return { field, code: ErrorCodes.input.invalid.code, message };
}

function isStaff(user: AuthUser): boolean {
    return user.role === "admin" || user.role === "moderator";
}

export class ListingsService {
    constructor(
        private readonly repository: ListingsRepository,
        private readonly categoriesService: CategoriesService,
        private readonly settingsService: SettingsService,
        private readonly watchlistRepository: WatchlistRepository,
        private readonly notifications: NotificationsService
    ) {}

    // ---- create / edit / publish ----

    async createDraft(
        sellerId: string,
        input: ListingInput & { title: string },
        creatorIpHash: string | null = null
    ): Promise<OwnerListing> {
        await this.requireVerifiedSeller(sellerId);
        await this.validateCrossFieldRules(input);
        if (input.categoryId) {
            await this.requireActiveCategory(input.categoryId);
        }

        const listing = await this.repository.createListing({
            id: v4(),
            sellerId,
            title: input.title,
            creatorIpHash
        });
        const updated = await this.repository.updateListing(
            listing.id,
            input
        );

        return this.ownerViewOf(updated ?? listing);
    }

    async updateListing(
        actor: AuthUser,
        listingId: string,
        input: ListingInput
    ): Promise<OwnerListing> {
        const listing = await this.requireOwnListing(actor, listingId);

        if (["ended", "sold", "cancelled"].includes(listing.status)) {
            throw conflictError(
                `A ${listing.status} listing can no longer be edited`
            );
        }

        if (listing.status === "active") {
            if (listing.bidCount > 0) {
                const blocked = Object.keys(input).filter(
                    (key) =>
                        !SAFE_FIELDS_AFTER_BIDS.includes(
                            key as keyof ListingInput
                        )
                );
                if (blocked.length > 0) {
                    throw conflictError(
                        `Bidding has started — only ${SAFE_FIELDS_AFTER_BIDS.join(", ")} can still be edited (blocked: ${blocked.join(", ")})`
                    );
                }
            } else if (
                input.durationHours !== undefined ||
                input.scheduledStartAt !== undefined
            ) {
                throw conflictError(
                    "The auction is already running — its schedule cannot be changed"
                );
            }
        }

        const merged: ListingInput = {
            title: listing.title,
            description: listing.description,
            categoryId: listing.categoryId,
            condition: listing.condition,
            startingPrice: listing.startingPrice,
            reservePrice: listing.reservePrice,
            buyNowPrice: listing.buyNowPrice,
            durationHours: listing.durationHours,
            scheduledStartAt: listing.scheduledStartAt,
            antiSnipeWindowSecs: listing.antiSnipeWindowSecs,
            antiSnipeExtensionSecs: listing.antiSnipeExtensionSecs,
            location: listing.location,
            shippingMethod: listing.shippingMethod,
            shippingPayer: listing.shippingPayer,
            shippingCost: listing.shippingCost,
            ...input
        };
        await this.validateCrossFieldRules(merged);

        if (input.categoryId) {
            await this.requireActiveCategory(input.categoryId);
        }

        const changes: Partial<ListingRow> = { ...input };
        // revising the starting price before any bid also moves the
        // current price of an already-active auction
        if (
            listing.status === "active" &&
            listing.bidCount === 0 &&
            input.startingPrice !== undefined &&
            input.startingPrice !== null
        ) {
            changes.currentPrice = input.startingPrice;
        }

        const updated = await this.repository.updateListing(
            listingId,
            changes
        );
        if (!updated) throw listingNotFoundError();
        return this.ownerViewOf(updated);
    }

    /**
     * Publishes a draft (or a rejected listing after fixes). Requires the
     * listing to be complete. Enters the moderation queue when
     * pre-moderation is enabled, otherwise goes live (or gets scheduled)
     * immediately.
     */
    async publishListing(
        actor: AuthUser,
        listingId: string
    ): Promise<OwnerListing> {
        const listing = await this.requireOwnListing(actor, listingId);
        await this.requireVerifiedSeller(listing.sellerId);

        if (listing.status !== "draft" && listing.status !== "rejected") {
            throw conflictError(
                `Only draft or rejected listings can be published (this one is ${listing.status})`
            );
        }

        const errors: ErrorDetail[] = [];
        const required: [keyof ListingRow, string][] = [
            ["description", "A description is required"],
            ["categoryId", "Pick a category"],
            ["condition", "Pick a condition"],
            ["startingPrice", "A starting price is required"],
            ["durationHours", "Pick an auction duration"],
            ["location", "An item location is required"],
            ["shippingMethod", "Pick a delivery option"]
        ];
        for (const [field, message] of required) {
            if (listing[field] === null || listing[field] === undefined) {
                errors.push(fieldError(field, message));
            }
        }
        if (
            listing.shippingMethod &&
            listing.shippingMethod !== "pickup" &&
            !listing.shippingPayer
        ) {
            errors.push(
                fieldError(
                    "shippingPayer",
                    "Choose who pays for courier delivery"
                )
            );
        }
        if ((await this.repository.countImages(listingId)) < 1) {
            errors.push(
                fieldError(
                    "images",
                    AppRequirements.media.listingImage.count.min.errorMessage
                )
            );
        }
        if (errors.length > 0) {
            throw validationError(
                errors,
                "The listing is incomplete and cannot be published yet"
            );
        }
        if (listing.categoryId) {
            await this.requireActiveCategory(listing.categoryId);
        }

        const settings = await this.settingsService.getSettings();
        const updated = settings.preModerationEnabled
            ? await this.repository.updateListing(listingId, {
                  status: "pending_review",
                  rejectionReason: null
              })
            : await this.goLive(listing);

        if (!updated) throw listingNotFoundError();
        return this.ownerViewOf(updated);
    }

    async cancelListing(
        actor: AuthUser,
        listingId: string
    ): Promise<OwnerListing> {
        const listing = await this.requireOwnListing(actor, listingId);

        const cancellable =
            listing.status === "scheduled" ||
            (listing.status === "active" && listing.bidCount === 0);
        if (!cancellable) {
            throw conflictError(
                listing.bidCount > 0
                    ? "An auction with bids cannot be cancelled"
                    : `A ${listing.status} listing cannot be cancelled`
            );
        }

        const updated = await this.repository.updateListing(listingId, {
            status: "cancelled"
        });
        if (!updated) throw listingNotFoundError();
        return this.ownerViewOf(updated);
    }

    async deleteListing(actor: AuthUser, listingId: string): Promise<void> {
        const listing = await this.requireOwnListing(actor, listingId);

        const deletable = [...PRE_LIVE_STATUSES, "cancelled"].includes(
            listing.status
        );
        if (!deletable) {
            throw conflictError(
                `A ${listing.status} listing cannot be deleted`
            );
        }

        const images = await this.repository.listImages(listingId);
        await this.repository.deleteListing(listingId);
        for (const image of images) {
            await this.removeImageFiles(image);
        }
    }

    // ---- images ----

    async addImages(
        actor: AuthUser,
        listingId: string,
        buffers: Buffer[]
    ): Promise<ListingImageView[]> {
        const listing = await this.requireOwnListing(actor, listingId);

        if (["ended", "sold", "cancelled"].includes(listing.status)) {
            throw conflictError(
                `A ${listing.status} listing can no longer be changed`
            );
        }

        const media = AppRequirements.media.listingImage;
        const existingCount = await this.repository.countImages(listingId);
        if (existingCount + buffers.length > media.count.max.value) {
            throw validationError(
                [fieldError("images", media.count.max.errorMessage)],
                media.count.max.errorMessage
            );
        }

        for (const [index, buffer] of buffers.entries()) {
            const imagePath = await processAndStoreImage(
                buffer,
                StorageDirs.listings,
                { maxDimension: media.maxDimension.value }
            );
            const thumbnailPath = await processAndStoreImage(
                buffer,
                StorageDirs.listings,
                { maxDimension: media.thumbnailDimension.value, quality: 75 }
            );
            await this.repository.addImage({
                id: v4(),
                listingId,
                imagePath,
                thumbnailPath,
                sortOrder: existingCount + index
            });
        }

        return imageViews(await this.repository.listImages(listingId));
    }

    async deleteImage(
        actor: AuthUser,
        listingId: string,
        imageId: string
    ): Promise<ListingImageView[]> {
        const listing = await this.requireOwnListing(actor, listingId);

        if (listing.bidCount > 0) {
            throw conflictError(
                "Bidding has started — images can no longer be removed"
            );
        }
        if (["ended", "sold", "cancelled"].includes(listing.status)) {
            throw conflictError(
                `A ${listing.status} listing can no longer be changed`
            );
        }

        const image = await this.repository.getImageById(imageId);
        if (!image || image.listingId !== listingId) {
            throw listingNotFoundError();
        }

        const count = await this.repository.countImages(listingId);
        if (count <= 1 && !PRE_LIVE_STATUSES.includes(listing.status)) {
            throw conflictError("A live listing must keep at least 1 image");
        }

        await this.repository.deleteImage(imageId);
        await this.removeImageFiles(image);

        return imageViews(await this.repository.listImages(listingId));
    }

    async reorderImages(
        actor: AuthUser,
        listingId: string,
        orderedImageIds: string[]
    ): Promise<ListingImageView[]> {
        const listing = await this.requireOwnListing(actor, listingId);

        if (listing.bidCount > 0) {
            throw conflictError(
                "Bidding has started — images can no longer be reordered"
            );
        }

        const images = await this.repository.listImages(listingId);
        const existingIds = images.map((image) => image.id).sort();
        const requestedIds = [...orderedImageIds].sort();
        if (
            existingIds.length !== requestedIds.length ||
            existingIds.some((id, i) => id !== requestedIds[i])
        ) {
            throw validationError(
                [
                    fieldError(
                        "imageIds",
                        "imageIds must contain every image of this listing exactly once"
                    )
                ]
            );
        }

        await this.repository.setImageOrder(listingId, orderedImageIds);
        return imageViews(await this.repository.listImages(listingId));
    }

    // ---- reading ----

    async browseListings(
        query: BrowseListingsQuery & { category?: string },
        viewer: AuthUser | null = null
    ) {
        let categoryIds: string[] | undefined;
        if (query.category) {
            categoryIds = await this.resolveCategorySubtree(query.category);
            if (categoryIds.length === 0) {
                return { listings: [], total: 0 };
            }
        }

        const { rows, total } = await this.repository.browseListings({
            ...query,
            categoryIds
        });

        const listings = await this.hydrateListings(rows, viewer);
        return { listings, total };
    }

    /** "More like this" for a listing detail page. */
    async similarListings(
        listingId: string,
        viewer: AuthUser | null,
        limit: number
    ): Promise<PublicListing[]> {
        const listing = await this.repository.getListingById(listingId);
        if (!listing) return [];
        const rows = await this.repository.similarListings(listing, limit);
        return this.hydrateListings(rows, viewer);
    }

    /** Homepage rails: ending soon, trending (most bids), and new. */
    async homepageRails(
        viewer: AuthUser | null,
        limit: number
    ): Promise<{
        endingSoon: PublicListing[];
        trending: PublicListing[];
        newest: PublicListing[];
    }> {
        const [endingSoon, trending, newest] = await Promise.all([
            this.repository.railEndingSoon(limit),
            this.repository.railTrending(limit),
            this.repository.railNewest(limit)
        ]);

        const [a, b, c] = await Promise.all([
            this.hydrateListings(endingSoon, viewer),
            this.hydrateListings(trending, viewer),
            this.hydrateListings(newest, viewer)
        ]);
        return { endingSoon: a, trending: b, newest: c };
    }

    /** Attaches images and the viewer's watch state to joined listing rows. */
    private async hydrateListings(
        rows: JoinedListingRow[],
        viewer: AuthUser | null
    ): Promise<PublicListing[]> {
        if (rows.length === 0) return [];
        const ids = rows.map((row) => row.listing.id);
        const [images, watchedSet] = await Promise.all([
            this.repository.listImagesForListings(ids),
            viewer
                ? this.watchlistRepository.watchedListingIds(viewer.id, ids)
                : Promise.resolve(new Set<string>())
        ]);
        const imagesByListing = groupImagesByListing(images);
        return rows.map((row) =>
            toPublicListing(
                row.listing,
                imagesByListing.get(row.listing.id) ?? [],
                row.seller,
                row.category,
                viewer ? watchedSet.has(row.listing.id) : undefined
            )
        );
    }

    async getListing(
        listingId: string,
        viewer: AuthUser | null
    ): Promise<PublicListing | OwnerListing> {
        const row = await this.repository.getListingDetail(listingId);
        if (!row) throw listingNotFoundError();

        const { listing, seller, category } = row;
        const isOwner = viewer?.id === listing.sellerId;
        const privileged = isOwner || (viewer !== null && isStaff(viewer));

        const publiclyVisible =
            ["active", "ended", "sold"].includes(listing.status) &&
            seller.status === "active";
        if (!publiclyVisible && !privileged) {
            throw listingNotFoundError();
        }

        // count a public view (not the owner's own) for seller analytics
        if (publiclyVisible && !isOwner) {
            void this.repository.incrementViewCount(listingId);
        }

        const images = await this.repository.listImages(listingId);
        return privileged
            ? toOwnerListing(listing, images, seller, category)
            : toPublicListing(listing, images, seller, category);
    }

    async myListings(
        sellerId: string,
        status: ListingStatus | undefined,
        page: number,
        limit: number
    ) {
        const { rows, total } = await this.repository.listBySeller(
            sellerId,
            status,
            page,
            limit
        );
        const listings = await Promise.all(
            rows.map((listing) => this.ownerViewOf(listing))
        );
        return { listings, total };
    }

    // ---- moderation ----

    async listForModeration(page: number, limit: number) {
        const { rows, total } = await this.repository.listForModeration(
            page,
            limit
        );
        const listings = await Promise.all(
            rows.map(async (row) =>
                toOwnerListing(
                    row.listing,
                    await this.repository.listImages(row.listing.id),
                    row.seller,
                    row.category
                )
            )
        );
        return { listings, total };
    }

    async approveListing(listingId: string): Promise<OwnerListing> {
        const listing = await this.requirePendingReview(listingId);
        const updated = await this.goLive(listing);
        if (!updated) throw listingNotFoundError();

        await this.notifications.dispatch({
            userId: updated.sellerId,
            type: "listing_approved",
            title: "Your listing was approved",
            body: `"${updated.title}" passed review and is now ${updated.status === "scheduled" ? "scheduled to go live" : "live"}.`,
            data: { listingId: updated.id, url: `/listings/${updated.id}` },
            ctaLabel: "View listing"
        });

        return this.ownerViewOf(updated);
    }

    async rejectListing(
        listingId: string,
        reason: string
    ): Promise<OwnerListing> {
        const listing = await this.requirePendingReview(listingId);
        const updated = await this.repository.updateListing(listing.id, {
            status: "rejected",
            rejectionReason: reason
        });
        if (!updated) throw listingNotFoundError();

        await this.notifications.dispatch({
            userId: updated.sellerId,
            type: "listing_rejected",
            title: "Your listing needs changes",
            body: `"${updated.title}" was not approved. Reason: ${reason}`,
            data: { listingId: updated.id, url: `/sell/${updated.id}/edit` },
            ctaLabel: "Edit listing"
        });

        return this.ownerViewOf(updated);
    }

    // ---- internals ----

    /** Activates now, or schedules if a future start time is set. Bakes in
     * the platform's default anti-snipe config when the listing didn't set
     * its own, so it persists through scheduled → active activation. */
    private async goLive(listing: ListingRow) {
        const settings = await this.settingsService.getSettings();
        const antiSnipe =
            listing.antiSnipeWindowSecs === null &&
            listing.antiSnipeExtensionSecs === null &&
            settings.defaultAntiSnipeWindowSecs !== null
                ? {
                      antiSnipeWindowSecs: settings.defaultAntiSnipeWindowSecs,
                      antiSnipeExtensionSecs:
                          settings.defaultAntiSnipeExtensionSecs
                  }
                : {};

        const startsInFuture =
            listing.scheduledStartAt !== null &&
            listing.scheduledStartAt.getTime() > Date.now() + 60_000;

        if (startsInFuture) {
            return this.repository.updateListing(listing.id, {
                status: "scheduled",
                rejectionReason: null,
                ...antiSnipe
            });
        }

        const now = new Date();
        const endsAt = new Date(
            now.getTime() + (listing.durationHours ?? 0) * 3600 * 1000
        );
        return this.repository.updateListing(listing.id, {
            status: "active",
            rejectionReason: null,
            scheduledStartAt: null,
            startedAt: now,
            endsAt,
            currentPrice: listing.startingPrice,
            ...antiSnipe
        });
    }

    private async requireOwnListing(
        actor: AuthUser,
        listingId: string
    ): Promise<ListingRow> {
        const listing = await this.repository.getListingById(listingId);
        // owners and staff get a 404 rather than 403 for listings they
        // can't touch — doesn't confirm existence to outsiders
        if (!listing || listing.sellerId !== actor.id) {
            throw listingNotFoundError();
        }
        return listing;
    }

    private async requirePendingReview(
        listingId: string
    ): Promise<ListingRow> {
        const listing = await this.repository.getListingById(listingId);
        if (!listing) throw listingNotFoundError();
        if (listing.status !== "pending_review") {
            throw conflictError(
                `This listing is not awaiting review (status: ${listing.status})`
            );
        }
        return listing;
    }

    private async requireVerifiedSeller(userId: string): Promise<void> {
        const user = await this.repository.getSellerById(userId);
        if (!user || user.status !== "active") {
            throw new HttpError(
                403,
                ErrorCodes.auth.forbidden.code,
                "Your account cannot list items right now",
                []
            );
        }
        if (!user.sellerVerifiedAt) {
            throw new HttpError(
                403,
                ErrorCodes.auth.forbidden.code,
                "Complete seller verification before listing items",
                []
            );
        }
    }

    private async requireActiveCategory(categoryId: string): Promise<void> {
        const category = await this.repository.getCategoryById(categoryId);
        if (!category || !category.isActive) {
            throw validationError([
                fieldError("categoryId", "This category does not exist")
            ]);
        }
    }

    private async validateCrossFieldRules(
        input: ListingInput
    ): Promise<void> {
        const errors: ErrorDetail[] = [];
        const { startingPrice, reservePrice, buyNowPrice } = input;

        if (
            reservePrice !== null &&
            reservePrice !== undefined &&
            startingPrice !== null &&
            startingPrice !== undefined &&
            reservePrice < startingPrice
        ) {
            errors.push(
                fieldError(
                    "reservePrice",
                    "Reserve price cannot be below the starting price"
                )
            );
        }
        if (buyNowPrice !== null && buyNowPrice !== undefined) {
            if (
                startingPrice !== null &&
                startingPrice !== undefined &&
                buyNowPrice <= startingPrice
            ) {
                errors.push(
                    fieldError(
                        "buyNowPrice",
                        "Buy-Now price must be above the starting price"
                    )
                );
            }
            if (
                reservePrice !== null &&
                reservePrice !== undefined &&
                buyNowPrice < reservePrice
            ) {
                errors.push(
                    fieldError(
                        "buyNowPrice",
                        "Buy-Now price cannot be below the reserve price"
                    )
                );
            }
        }

        const window = input.antiSnipeWindowSecs ?? null;
        const extension = input.antiSnipeExtensionSecs ?? null;
        if ((window === null) !== (extension === null)) {
            errors.push(
                fieldError(
                    "antiSnipeWindowSecs",
                    "Set both anti-sniping values, or neither"
                )
            );
        }

        if (errors.length > 0) throw validationError(errors);
    }

    private async resolveCategorySubtree(
        slugOrId: string
    ): Promise<string[]> {
        const all = await this.categoriesService.listAllForAdmin();
        const root = all.find(
            (category) =>
                (category.slug === slugOrId || category.id === slugOrId) &&
                category.isActive
        );
        if (!root) return [];

        const childrenByParent = new Map<string, string[]>();
        for (const category of all) {
            if (!category.isActive || !category.parentId) continue;
            const bucket = childrenByParent.get(category.parentId) ?? [];
            bucket.push(category.id);
            childrenByParent.set(category.parentId, bucket);
        }

        const ids: string[] = [];
        const queue = [root.id];
        while (queue.length > 0) {
            const id = queue.shift()!;
            ids.push(id);
            queue.push(...(childrenByParent.get(id) ?? []));
        }
        return ids;
    }

    private async ownerViewOf(listing: ListingRow): Promise<OwnerListing> {
        const [images, seller, category] = await Promise.all([
            this.repository.listImages(listing.id),
            this.repository.getSellerById(listing.sellerId),
            listing.categoryId
                ? this.repository.getCategoryById(listing.categoryId)
                : Promise.resolve(null)
        ]);
        return toOwnerListing(listing, images, seller!, category);
    }

    private async removeImageFiles(image: ListingImageRow): Promise<void> {
        try {
            await deleteStoredFile(
                resolveStoredFile(StorageDirs.listings, image.imagePath)
            );
            await deleteStoredFile(
                resolveStoredFile(StorageDirs.listings, image.thumbnailPath)
            );
        } catch {
            // best effort — an orphaned file must not fail the request
        }
    }
}
