import { createHmac } from "crypto";
import { v4 } from "uuid";
import { BidsRepository } from "./bids.repository";
import {
    BidContext,
    BidRow,
    DbClient,
    PublicBid,
    StaffBid
} from "./bids.types";
import {
    BidIncrementsService,
    BidIncrementTier
} from "../bid-increments/bid-increments.service";
import {
    EngineState,
    applySubmission,
    minNextBid
} from "./bids.engine";
import { HttpError } from "../../utils";
import { ErrorCodes } from "../../constants";
import { AuthUser, ErrorDetail } from "../../types";
// concrete import — the config barrel would be circular here
import { ENV } from "../../config/env";

type ListingRow = NonNullable<
    Awaited<ReturnType<BidsRepository["getListingById"]>>
>;

function notFoundError() {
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

function bidTooLowError(minAcceptable: number, message: string) {
    const detail: ErrorDetail = {
        field: "maxAmount",
        code: ErrorCodes.input.invalid.code,
        message: `${message} (Rs ${minAcceptable.toLocaleString("en-IN")})`
    };
    return new HttpError(
        400,
        ErrorCodes.input.invalid.code,
        detail.message,
        [detail]
    );
}

/**
 * Stable per-listing pseudonym, e.g. "Bidder_4f2a". Keyed with a server
 * secret so knowing a user's id (public on profiles) is not enough to
 * recompute the alias and unmask their bidding activity.
 */
export function bidderAliasFor(listingId: string, bidderId: string): string {
    const digest = createHmac("sha256", ENV.AUTH_ACCESS_TOKEN_SECRET)
        .update(`bid-alias:${listingId}:${bidderId}`)
        .digest("hex");
    return `Bidder_${digest.slice(0, 4)}`;
}

function isStaff(user: AuthUser): boolean {
    return user.role === "admin" || user.role === "moderator";
}

export class BidsService {
    constructor(
        private readonly repository: BidsRepository,
        private readonly bidIncrementsService: BidIncrementsService
    ) {}

    /**
     * Places a max bid (eBay proxy model). Runs in a transaction holding
     * the listing's row lock, so concurrent bids on one auction are
     * strictly serialized and every rule is re-checked against current
     * state — client state is never trusted.
     */
    async placeBid(
        bidder: AuthUser,
        listingId: string,
        maxAmount: number
    ): Promise<BidContext> {
        const tiers = await this.bidIncrementsService.listTiers();

        return this.repository.transaction(async (tx) => {
            const listing = await this.repository.getListingForUpdate(
                listingId,
                tx
            );
            if (!listing) throw notFoundError();

            const seller = await this.repository.getUserById(
                listing.sellerId,
                tx
            );
            // listings that aren't publicly visible 404 rather than leak
            if (
                !seller ||
                seller.status !== "active" ||
                !["active", "ended", "sold"].includes(listing.status)
            ) {
                throw notFoundError();
            }

            const now = new Date();
            if (
                listing.status !== "active" ||
                !listing.endsAt ||
                listing.endsAt.getTime() <= now.getTime() ||
                listing.startingPrice === null
            ) {
                throw conflictError("This auction is no longer open for bids");
            }
            if (listing.sellerId === bidder.id) {
                throw new HttpError(
                    403,
                    ErrorCodes.auth.forbidden.code,
                    "You cannot bid on your own listing",
                    []
                );
            }

            const myMax = await this.repository.getEffectiveMax(
                listingId,
                bidder.id,
                tx
            );
            if (myMax !== null && maxAmount <= myMax) {
                throw bidTooLowError(
                    myMax + 1,
                    "Your new maximum must be higher than your current maximum bid"
                );
            }

            const state = await this.engineStateOf(listing, tx);
            const outcome = applySubmission(
                state,
                bidder.id,
                maxAmount,
                tiers
            );
            if (!outcome.accepted) {
                throw bidTooLowError(
                    outcome.minAcceptable,
                    "Bid too low — the minimum you can bid is"
                );
            }

            const baseSeq = await this.repository.getNextSeq(listingId, tx);
            await this.repository.insertBids(
                outcome.events.map((event, i) => ({
                    id: v4(),
                    listingId,
                    bidderId: event.bidderId,
                    seq: baseSeq + i,
                    amount: event.amount,
                    maxAmount: event.maxAmount,
                    isAuto: event.isAuto,
                    createdAt: now
                })),
                tx
            );

            // anti-sniping: a competitive bid inside the closing window
            // pushes the end time out
            let endsAt = listing.endsAt;
            if (
                (outcome.leaderChanged || outcome.priceChanged) &&
                listing.antiSnipeWindowSecs !== null &&
                listing.antiSnipeExtensionSecs !== null &&
                endsAt.getTime() - now.getTime() <=
                    listing.antiSnipeWindowSecs * 1000
            ) {
                endsAt = new Date(
                    endsAt.getTime() +
                        listing.antiSnipeExtensionSecs * 1000
                );
            }

            const bidCount = listing.bidCount + outcome.events.length;
            await this.repository.updateListingAuctionState(
                listingId,
                {
                    currentPrice: outcome.state.currentPrice,
                    bidCount,
                    leadingBidderId: outcome.state.leaderId,
                    endsAt
                },
                tx
            );

            return this.buildContext(
                { ...listing, ...outcome.state, bidCount, endsAt },
                outcome.state,
                bidder.id,
                maxAmount,
                tiers
            );
        });
    }

    /** Public bid history (masked) plus the viewer's own bid context. */
    async getHistory(
        listingId: string,
        viewer: AuthUser | null,
        page: number,
        limit: number
    ) {
        const listing = await this.repository.getListingById(listingId);
        if (!listing) throw notFoundError();

        const seller = await this.repository.getUserById(listing.sellerId);
        const privileged =
            viewer !== null &&
            (viewer.id === listing.sellerId || isStaff(viewer));
        const publiclyVisible =
            ["active", "ended", "sold"].includes(listing.status) &&
            seller !== null &&
            seller.status === "active";
        if (!publiclyVisible && !privileged) throw notFoundError();

        const { rows, total } = await this.repository.listActiveBids(
            listingId,
            page,
            limit
        );
        const bids: PublicBid[] = rows.map((row) => ({
            id: row.id,
            bidderAlias: bidderAliasFor(listingId, row.bidderId),
            isYou: viewer?.id === row.bidderId,
            amount: row.amount,
            isAuto: row.isAuto,
            createdAt: row.createdAt
        }));

        const tiers = await this.bidIncrementsService.listTiers();
        const state = await this.engineStateOf(listing);
        const myMax = viewer
            ? await this.repository.getEffectiveMax(listingId, viewer.id)
            : null;
        const context = this.buildContext(
            listing,
            state,
            viewer?.id ?? null,
            myMax,
            tiers
        );

        return { bids, total, context };
    }

    // ---- staff ----

    /** Full history with real identities, for admin/moderator review. */
    async getStaffHistory(listingId: string): Promise<StaffBid[]> {
        const listing = await this.repository.getListingById(listingId);
        if (!listing) throw notFoundError();

        const rows = await this.repository.listAllBidsWithBidders(listingId);
        return rows.map(({ bid, bidder }) => ({
            id: bid.id,
            seq: bid.seq,
            bidder: {
                id: bidder.id,
                fullName: bidder.fullName,
                emailAddress: bidder.emailAddress
            },
            amount: bid.amount,
            maxAmount: bid.maxAmount,
            isAuto: bid.isAuto,
            status: bid.status,
            retractedAt: bid.retractedAt,
            retractionReason: bid.retractionReason,
            createdAt: bid.createdAt
        }));
    }

    /**
     * Admin-only bid retraction (fraud/error). Voids the submission, then
     * replays the remaining submissions through the same engine so the
     * price, leader and visible history are exactly what they would have
     * been had the bid never happened. Logged to the audit trail.
     */
    async retractBid(
        actor: AuthUser,
        bidId: string,
        reason: string
    ): Promise<StaffBid[]> {
        const tiers = await this.bidIncrementsService.listTiers();

        const listingId = await this.repository.transaction(async (tx) => {
            const bid = await this.repository.getBidById(bidId, tx);
            if (!bid) {
                throw new HttpError(
                    404,
                    ErrorCodes.resource.notFound.code,
                    "Bid not found",
                    []
                );
            }

            const listing = await this.repository.getListingForUpdate(
                bid.listingId,
                tx
            );
            if (!listing || listing.startingPrice === null) {
                throw notFoundError();
            }
            if (bid.status !== "active") {
                throw conflictError("This bid is already retracted");
            }
            if (bid.isAuto) {
                throw conflictError(
                    "Auto-bids cannot be retracted directly — retract the bid that set the ceiling instead"
                );
            }
            if (listing.status !== "active") {
                throw conflictError(
                    "Bids can only be retracted while the auction is running"
                );
            }

            await this.repository.markBidRetracted(
                bidId,
                actor.id,
                reason,
                tx
            );

            const replayed = await this.replayAuction(
                listing,
                actor.id,
                tiers,
                tx
            );

            await this.repository.insertAuditLog(
                {
                    id: v4(),
                    actorId: actor.id,
                    action: "bid.retract",
                    targetType: "bid",
                    targetId: bidId,
                    details: {
                        listingId: listing.id,
                        bidderId: bid.bidderId,
                        amount: bid.amount,
                        maxAmount: bid.maxAmount,
                        reason,
                        priorPrice: listing.currentPrice,
                        priorLeaderId: listing.leadingBidderId,
                        newPrice: replayed.currentPrice,
                        newLeaderId: replayed.leaderId
                    }
                },
                tx
            );

            return listing.id;
        });

        return this.getStaffHistory(listingId);
    }

    // ---- internals ----

    /**
     * Rebuilds an auction from its still-standing submissions: deletes the
     * derived auto rows, reruns the engine over the submissions in order,
     * rewrites their visible amounts/positions and regenerates the auto
     * rows, then fixes the listing's price/leader/count.
     */
    private async replayAuction(
        listing: ListingRow,
        actorId: string,
        tiers: BidIncrementTier[],
        tx: DbClient
    ): Promise<EngineState> {
        const submissions = await this.repository.listActiveSubmissions(
            listing.id,
            tx
        );
        await this.repository.deleteActiveAutoBids(listing.id, tx);

        let state: EngineState = {
            startingPrice: listing.startingPrice!,
            reservePrice: listing.reservePrice,
            currentPrice: listing.startingPrice!,
            leaderId: null,
            leaderMax: null
        };
        // fresh seq range: retracted rows keep theirs, the unique index
        // stays happy and relative order of active rows is correct
        let seq = await this.repository.getNextSeq(listing.id, tx);
        let activeCount = 0;

        for (const submission of submissions) {
            const outcome = applySubmission(
                state,
                submission.bidderId,
                submission.maxAmount ?? 0,
                tiers
            );
            if (!outcome.accepted) {
                // cannot normally happen — a bid valid in a hotter auction
                // is valid in a cooler one; void it defensively
                await this.repository.markBidRetracted(
                    submission.id,
                    actorId,
                    "Invalidated by a bid retraction",
                    tx
                );
                continue;
            }
            for (const event of outcome.events) {
                if (event.isAuto) {
                    await this.repository.insertBids(
                        [
                            {
                                id: v4(),
                                listingId: listing.id,
                                bidderId: event.bidderId,
                                seq: seq++,
                                amount: event.amount,
                                maxAmount: null,
                                isAuto: true,
                                createdAt: submission.createdAt
                            }
                        ],
                        tx
                    );
                } else {
                    await this.repository.updateBidPosition(
                        submission.id,
                        event.amount,
                        seq++,
                        tx
                    );
                }
                activeCount++;
            }
            state = outcome.state;
        }

        await this.repository.updateListingAuctionState(
            listing.id,
            {
                currentPrice: state.currentPrice,
                bidCount: activeCount,
                leadingBidderId: state.leaderId,
                endsAt: listing.endsAt
            },
            tx
        );
        return state;
    }

    private async engineStateOf(
        listing: ListingRow,
        client?: DbClient
    ): Promise<EngineState> {
        const leaderMax = listing.leadingBidderId
            ? await this.repository.getEffectiveMax(
                  listing.id,
                  listing.leadingBidderId,
                  client
              )
            : null;
        return {
            startingPrice: listing.startingPrice ?? 0,
            reservePrice: listing.reservePrice,
            currentPrice:
                listing.currentPrice ?? listing.startingPrice ?? 0,
            leaderId: listing.leadingBidderId,
            leaderMax
        };
    }

    private buildContext(
        listing: Pick<
            ListingRow,
            | "id"
            | "bidCount"
            | "endsAt"
            | "status"
            | "reservePrice"
            | "currentPrice"
        >,
        state: EngineState,
        viewerId: string | null,
        myMaxAmount: number | null,
        tiers: BidIncrementTier[]
    ): BidContext {
        const open =
            listing.status === "active" &&
            listing.endsAt !== null &&
            listing.endsAt.getTime() > Date.now();
        return {
            listingId: listing.id,
            currentPrice: listing.currentPrice,
            bidCount: listing.bidCount,
            endsAt: listing.endsAt,
            minNextBid: open ? minNextBid(state, tiers) : null,
            hasReserve: listing.reservePrice !== null,
            reserveMet:
                listing.reservePrice !== null &&
                listing.currentPrice !== null
                    ? listing.currentPrice >= listing.reservePrice
                    : null,
            isLeading:
                viewerId !== null && state.leaderId === viewerId,
            myMaxAmount
        };
    }
}

export type { BidRow };
