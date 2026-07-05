import { v4 } from "uuid";
import { WatchlistRepository } from "./watchlist.repository";
import { WatchState } from "./watchlist.types";
import { ListingsRepository } from "../listings/listings.repository";
import { PublicListing } from "../listings/listings.types";
import {
    groupImagesByListing,
    toPublicListing
} from "../listings/listings.mappers";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";
import { AuthUser } from "../../types";

const PUBLIC_STATUSES = ["active", "ended", "sold"];

function notFoundError() {
    return new HttpError(
        404,
        ErrorCodes.resource.notFound.code,
        "Listing not found",
        []
    );
}

export class WatchlistService {
    constructor(
        private readonly repository: WatchlistRepository,
        private readonly listingsRepository: ListingsRepository
    ) {}

    async watch(user: AuthUser, listingId: string): Promise<WatchState> {
        await this.requireVisibleListing(listingId);
        await this.repository.add(v4(), user.id, listingId);
        return {
            watched: true,
            watcherCount: await this.repository.watcherCount(listingId)
        };
    }

    async unwatch(user: AuthUser, listingId: string): Promise<WatchState> {
        await this.repository.remove(user.id, listingId);
        return {
            watched: false,
            watcherCount: await this.repository.watcherCount(listingId)
        };
    }

    async watchState(
        viewer: AuthUser | null,
        listingId: string
    ): Promise<WatchState> {
        const [watched, watcherCount] = await Promise.all([
            viewer
                ? this.repository.isWatched(viewer.id, listingId)
                : Promise.resolve(false),
            this.repository.watcherCount(listingId)
        ]);
        return { watched, watcherCount };
    }

    async myWatchlist(
        userId: string,
        page: number,
        limit: number
    ): Promise<{ listings: PublicListing[]; total: number }> {
        const { ids, total } = await this.repository.listWatchedIds(
            userId,
            page,
            limit
        );
        if (ids.length === 0) return { listings: [], total };

        const [rows, images] = await Promise.all([
            this.listingsRepository.getListingsByIds(ids),
            this.listingsRepository.listImagesForListings(ids)
        ]);
        const imagesByListing = groupImagesByListing(images);
        const byId = new Map(rows.map((row) => [row.listing.id, row]));

        // preserve the saved-newest-first order; drop any no-longer-visible
        const listings = ids.flatMap((id) => {
            const row = byId.get(id);
            if (!row) return [];
            return [
                toPublicListing(
                    row.listing,
                    imagesByListing.get(id) ?? [],
                    row.seller,
                    row.category,
                    true
                )
            ];
        });
        return { listings, total };
    }

    private async requireVisibleListing(listingId: string): Promise<void> {
        const listing = await this.listingsRepository.getListingById(
            listingId
        );
        if (!listing || !PUBLIC_STATUSES.includes(listing.status)) {
            throw notFoundError();
        }
        const seller = await this.listingsRepository.getSellerById(
            listing.sellerId
        );
        if (!seller || seller.status !== "active") throw notFoundError();
    }
}
