import { createHmac } from "crypto";
import { v4 } from "uuid";
import { BidsRepository } from "./bids.repository";
import {
    BidContext,
    BidFlagView,
    BidRow,
    DbClient,
    LeaderboardEntry,
    StaffBid
} from "./bids.types";
import {
    BidIncrementsService,
    BidIncrementTier
} from "../bid-increments/bid-increments.service";
import { WalletService } from "../wallet/wallet.service";
import { NotificationsService } from "../notifications/notifications.service";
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
import {
    AuctionBidTick,
    RtLeaderboardEntry,
    realtime,
    storeLeaderboard
} from "../../lib/realtime";

// how many masked leaderboard rows each live broadcast carries
const REALTIME_TOP_N = 20;

type FinalizeResult =
    | { kind: "noop" }
    | {
          kind: "sold";
          winnerId: string;
          sellerId: string;
          orderId: string;
          price: number;
          title: string;
          bidderIds: string[];
      }
    | {
          kind: "ended";
          price: number | null;
          title: string;
          bidderIds: string[];
      };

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
        private readonly bidIncrementsService: BidIncrementsService,
        private readonly walletService: WalletService,
        private readonly notifications: NotificationsService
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
        maxAmount: number,
        bidderIpHash: string | null = null
    ): Promise<BidContext> {
        const tiers = await this.bidIncrementsService.listTiers();

        let broadcast: {
            tick: AuctionBidTick;
            outbidUserId?: string;
        } | null = null;
        // set inside the tx when the bidder shares an IP with the seller
        let shillSellerId: string | null = null;

        const context = await this.repository.transaction(async (tx) => {
            const listing = await this.repository.getListingForUpdate(
                listingId,
                tx
            );
            if (!listing) throw notFoundError();

            // captured before the bid moves it, to notify a dethroned leader
            const previousLeaderId = listing.leadingBidderId;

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

            // Soft shill signal: the bidder shares an IP with the seller.
            // Never blocks the bid — just flagged for manual review.
            if (
                bidderIpHash !== null &&
                listing.creatorIpHash !== null &&
                bidderIpHash === listing.creatorIpHash
            ) {
                shillSellerId = listing.sellerId;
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

            // funds gate: the wallet must cover the full private max
            // (locks the bidder's user row — always after the listing
            // lock). The money is held only while leading.
            await this.walletService.assertCanCover(
                tx,
                bidder.id,
                maxAmount,
                listingId
            );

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

            // the leader's max is locked; taking the lead replaces (and
            // thereby releases) the previous leader's hold
            if (outcome.state.leaderId === bidder.id) {
                await this.walletService.setLeaderHold(
                    tx,
                    listingId,
                    bidder.id,
                    maxAmount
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

            const bidderCount = await this.repository.countDistinctBidders(
                listingId,
                tx
            );
            const myAvailable = await this.walletService.availableWithin(
                tx,
                bidder.id
            );

            broadcast = {
                tick: {
                    listingId,
                    bidderAlias: bidderAliasFor(listingId, bidder.id),
                    amount: outcome.state.currentPrice,
                    isAuto: false,
                    at: now.toISOString()
                },
                outbidUserId:
                    outcome.leaderChanged &&
                    previousLeaderId !== null &&
                    previousLeaderId !== outcome.state.leaderId
                        ? previousLeaderId
                        : undefined
            };

            return this.buildContext(
                { ...listing, ...outcome.state, bidCount, endsAt },
                outcome.state,
                bidder.id,
                maxAmount,
                bidderCount,
                myAvailable,
                tiers
            );
        });

        // post-commit so a realtime hiccup can't roll back a real bid
        if (broadcast) await this.broadcastAuction(listingId, broadcast);

        // raise the shill soft-flag post-commit (best-effort, deduped)
        if (shillSellerId) {
            try {
                await this.repository.insertBidFlag({
                    id: v4(),
                    listingId,
                    bidderId: bidder.id,
                    sellerId: shillSellerId,
                    reason: "shared_ip"
                });
            } catch (error) {
                console.error("Failed to record shill bid flag", error);
            }
        }

        return context;
    }

    /**
     * Public leaderboard — one masked row per standing bidder (their
     * highest visible amount, never the private ceiling) plus the
     * viewer's own bid context.
     */
    async getLeaderboard(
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

        const rows = await this.repository.listActiveBids(listingId);
        const allBidders = this.buildLeaderboardEntries(
            listing,
            rows,
            viewer?.id ?? null
        );
        const bidders = allBidders.slice((page - 1) * limit, page * limit);

        const tiers = await this.bidIncrementsService.listTiers();
        const state = await this.engineStateOf(listing);
        const myMax = viewer
            ? await this.repository.getEffectiveMax(listingId, viewer.id)
            : null;
        const myAvailable = viewer
            ? await this.walletService.quickAvailable(viewer.id)
            : null;
        const context = this.buildContext(
            listing,
            state,
            viewer?.id ?? null,
            myMax,
            allBidders.length,
            myAvailable,
            tiers
        );

        return { bidders, total: allBidders.length, context };
    }

    /** One masked entry per standing bidder, leader first then by amount. */
    private buildLeaderboardEntries(
        listing: ListingRow,
        rows: BidRow[],
        viewerId: string | null
    ): LeaderboardEntry[] {
        const byBidder = new Map<
            string,
            { amount: number; lastBidAt: Date }
        >();
        for (const row of rows) {
            const entry = byBidder.get(row.bidderId);
            byBidder.set(row.bidderId, {
                amount: Math.max(entry?.amount ?? 0, row.amount),
                // user-placed bids mark activity; auto-raises don't
                lastBidAt:
                    row.isAuto && entry ? entry.lastBidAt : row.createdAt
            });
        }

        return [...byBidder.entries()]
            .map(([bidderId, entry]) => ({
                bidderAlias: bidderAliasFor(listing.id, bidderId),
                isYou: viewerId === bidderId,
                amount: entry.amount,
                isLeading: listing.leadingBidderId === bidderId,
                lastBidAt: entry.lastBidAt
            }))
            .sort(
                (a, b) =>
                    Number(b.isLeading) - Number(a.isLeading) ||
                    b.amount - a.amount ||
                    a.lastBidAt.getTime() - b.lastBidAt.getTime()
            );
    }

    /**
     * Rebuilds the masked leaderboard, refreshes the Redis sorted set that
     * backs it, and broadcasts the new auction state to the listing's room.
     * Best-effort: a realtime failure must never break a bid.
     */
    private async broadcastAuction(
        listingId: string,
        extras?: { tick?: AuctionBidTick; outbidUserId?: string }
    ): Promise<void> {
        try {
            const listing = await this.repository.getListingById(listingId);
            if (!listing) return;

            const rows = await this.repository.listActiveBids(listingId);
            const entries = this.buildLeaderboardEntries(listing, rows, null);
            const rtEntries: RtLeaderboardEntry[] = entries.map((entry) => ({
                bidderAlias: entry.bidderAlias,
                amount: entry.amount,
                isLeading: entry.isLeading,
                lastBidAt: entry.lastBidAt.toISOString()
            }));
            await storeLeaderboard(listingId, rtEntries);

            realtime.emitAuctionUpdate({
                listingId,
                currentPrice: listing.currentPrice,
                bidCount: listing.bidCount,
                bidderCount: entries.length,
                endsAt: listing.endsAt ? listing.endsAt.toISOString() : null,
                leaderboard: rtEntries.slice(0, REALTIME_TOP_N),
                serverNow: Date.now()
            });
            if (extras?.tick) realtime.emitBidTick(extras.tick);
            if (extras?.outbidUserId) {
                realtime.notifyUser(extras.outbidUserId, "you:outbid", {
                    listingId
                });
                await this.notifications.dispatch({
                    userId: extras.outbidUserId,
                    type: "outbid",
                    title: "You've been outbid",
                    body: `Someone placed a higher bid on "${listing.title}". Raise your maximum to take the lead again.`,
                    data: { listingId, url: `/listings/${listingId}` },
                    ctaLabel: "Raise your bid"
                });
            }
        } catch (error) {
            console.error("Realtime auction broadcast failed", error);
        }
    }

    // ---- staff ----

    /** Full history with real identities, for admin/moderator review. */
    async getStaffHistory(
        listingId: string,
        page: number,
        limit: number
    ): Promise<{ bids: StaffBid[]; total: number }> {
        const listing = await this.repository.getListingById(listingId);
        if (!listing) throw notFoundError();

        const { rows, total } = await this.repository.listAllBidsWithBidders(
            listingId,
            page,
            limit
        );
        const bids = rows.map(({ bid, bidder }) => ({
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
        return { bids, total };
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
    ): Promise<void> {
        const tiers = await this.bidIncrementsService.listTiers();
        let affectedListingId: string | null = null;

        await this.repository.transaction(async (tx) => {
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
            affectedListingId = listing.id;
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

            let replayed = await this.replayAuction(
                listing,
                actor.id,
                tiers,
                tx
            );
            // funds-aware: leadership may fall to a bidder whose money
            // was released and spent elsewhere since — void their bids
            // and replay again until the leader can cover their max
            while (replayed.leaderId !== null) {
                const available = await this.walletService.availableFor(
                    tx,
                    replayed.leaderId,
                    listing.id
                );
                if (available >= (replayed.leaderMax ?? 0)) break;
                const submissions =
                    await this.repository.listActiveSubmissions(
                        listing.id,
                        tx
                    );
                for (const submission of submissions) {
                    if (submission.bidderId !== replayed.leaderId) continue;
                    await this.repository.markBidRetracted(
                        submission.id,
                        actor.id,
                        "Invalidated by a bid retraction — insufficient balance",
                        tx
                    );
                }
                replayed = await this.replayAuction(
                    listing,
                    actor.id,
                    tiers,
                    tx
                );
            }
            if (replayed.leaderId !== null) {
                await this.walletService.setLeaderHold(
                    tx,
                    listing.id,
                    replayed.leaderId,
                    replayed.leaderMax!
                );
            } else {
                await this.walletService.releaseHold(tx, listing.id);
            }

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
        });

        // the replay rewrote the visible history — push the new state
        if (affectedListingId) await this.broadcastAuction(affectedListingId);
    }

    /**
     * Auction clock: closes every due active listing in its own
     * transaction under the listing row lock (so a racing bid or an
     * anti-snipe extension is honored). Sold auctions capture the
     * winner's payment into escrow; everything else just releases the
     * leader's hold.
     */
    async finalizeDueListings(): Promise<{ sold: number; ended: number }> {
        const dueIds = await this.repository.listDueActiveListingIds();
        let sold = 0;
        let ended = 0;

        for (const listingId of dueIds) {
            const result = await this.repository.transaction(
                async (tx): Promise<FinalizeResult> => {
                    const listing = await this.repository.getListingForUpdate(
                        listingId,
                        tx
                    );
                    if (
                        !listing ||
                        listing.status !== "active" ||
                        !listing.endsAt ||
                        listing.endsAt.getTime() > Date.now()
                    ) {
                        return { kind: "noop" };
                    }

                    const reserveMet =
                        listing.reservePrice === null ||
                        (listing.currentPrice ?? 0) >= listing.reservePrice;

                    // snapshot participants inside the tx for the result fan-out
                    const bidderIds =
                        await this.repository.getDistinctBidderIds(
                            listingId,
                            tx
                        );

                    if (
                        listing.bidCount > 0 &&
                        listing.leadingBidderId !== null &&
                        listing.currentPrice !== null &&
                        reserveMet
                    ) {
                        const { orderId } =
                            await this.walletService.captureSale(tx, {
                                listingId,
                                buyerId: listing.leadingBidderId,
                                sellerId: listing.sellerId,
                                amount: listing.currentPrice
                            });
                        await this.repository.setListingStatus(
                            listingId,
                            "sold",
                            tx
                        );
                        return {
                            kind: "sold",
                            winnerId: listing.leadingBidderId,
                            sellerId: listing.sellerId,
                            orderId,
                            price: listing.currentPrice,
                            title: listing.title,
                            bidderIds
                        };
                    }

                    await this.walletService.releaseHold(tx, listingId);
                    await this.repository.setListingStatus(
                        listingId,
                        "ended",
                        tx
                    );
                    return {
                        kind: "ended",
                        price: listing.currentPrice ?? null,
                        title: listing.title,
                        bidderIds
                    };
                }
            );

            // broadcast the close outside the tx (best-effort)
            if (result.kind === "sold") {
                sold++;
                realtime.emitAuctionEnded({
                    listingId,
                    status: "sold",
                    currentPrice: result.price,
                    serverNow: Date.now()
                });
                realtime.notifyUser(result.winnerId, "you:won", {
                    listingId,
                    amount: result.price
                });
                await this.notifyAuctionResult(listingId, result);
                await this.notifications.dispatch({
                    userId: result.sellerId,
                    type: "order_placed",
                    title: "Your item sold!",
                    body: `"${result.title}" sold for Rs ${result.price.toLocaleString("en-IN")}. Arrange shipping from your orders.`,
                    data: {
                        orderId: result.orderId,
                        url: `/orders/${result.orderId}`
                    },
                    ctaLabel: "View order"
                });
            } else if (result.kind === "ended") {
                ended++;
                realtime.emitAuctionEnded({
                    listingId,
                    status: "ended",
                    currentPrice: result.price,
                    serverNow: Date.now()
                });
                await this.notifyAuctionResult(listingId, result);
            }
        }
        return { sold, ended };
    }

    /**
     * Won/lost fan-out after a close. The winner (sold) gets `auction_won`;
     * every other participant gets `auction_lost` — including all bidders when
     * the auction ended without clearing the reserve.
     */
    private async notifyAuctionResult(
        listingId: string,
        result: Extract<FinalizeResult, { kind: "sold" | "ended" }>
    ): Promise<void> {
        const url = `/listings/${listingId}`;

        if (result.kind === "sold") {
            await this.notifications.dispatch({
                userId: result.winnerId,
                type: "auction_won",
                title: `You won "${result.title}"!`,
                body: `Congratulations — your winning bid was Rs ${result.price.toLocaleString("en-IN")}. Head to your wallet to complete the purchase.`,
                data: { listingId, url },
                ctaLabel: "View auction"
            });
        }

        const winnerId =
            result.kind === "sold" ? result.winnerId : null;
        const losers = result.bidderIds.filter((id) => id !== winnerId);
        if (losers.length === 0) return;

        const body =
            result.kind === "sold"
                ? `"${result.title}" has ended and was won by another bidder. Better luck next time!`
                : `"${result.title}" has ended without meeting its reserve, so it didn't sell.`;

        await this.notifications.dispatchMany(losers, {
            type: "auction_lost",
            title: `Auction ended: ${result.title}`,
            body,
            data: { listingId, url },
            ctaLabel: "Browse similar"
        });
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
        bidderCount: number,
        myAvailable: number | null,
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
            bidderCount,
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
            myMaxAmount,
            myAvailable
        };
    }

    // ---- shill soft-flags (staff) ----

    async listBidFlags(
        status: "open" | "reviewed" | undefined,
        page: number,
        limit: number
    ): Promise<{ flags: BidFlagView[]; total: number }> {
        const { rows, total } = await this.repository.listBidFlags(
            status,
            page,
            limit
        );
        const flags: BidFlagView[] = rows.map((row) => ({
            id: row.flag.id,
            listing: { id: row.flag.listingId, title: row.listingTitle },
            bidder: { id: row.flag.bidderId, fullName: row.bidderName },
            seller: { id: row.flag.sellerId, fullName: row.sellerName },
            reason: row.flag.reason,
            status: row.flag.status,
            createdAt: row.flag.createdAt
        }));
        return { flags, total };
    }

    async reviewBidFlag(actor: AuthUser, id: string): Promise<void> {
        const flag = await this.repository.reviewBidFlag(id, actor.id);
        if (!flag) throw notFoundError();
        await this.repository.insertAuditLog({
            id: v4(),
            actorId: actor.id,
            action: "bid_flag.review",
            targetType: "bid_flag",
            targetId: id,
            details: {
                listingId: flag.listingId,
                bidderId: flag.bidderId,
                sellerId: flag.sellerId,
                reason: flag.reason
            }
        });
    }

    /**
     * Admin takedown of a listing. Runs under the listing row lock so it's
     * money-safe: any leader's hold is released (funds are only *held*, not
     * captured, while an auction is live) before the listing is cancelled.
     * Audited; the seller is notified.
     */
    async adminRemoveListing(
        actor: AuthUser,
        listingId: string,
        reason: string
    ): Promise<void> {
        const removed = await this.repository.transaction(async (tx) => {
            const listing = await this.repository.getListingForUpdate(
                listingId,
                tx
            );
            if (!listing) throw notFoundError();
            if (["sold", "ended", "cancelled"].includes(listing.status)) {
                throw conflictError("This listing is already closed");
            }

            await this.walletService.releaseHold(tx, listingId);
            await this.repository.setListingStatus(listingId, "cancelled", tx);
            await this.repository.insertAuditLog(
                {
                    id: v4(),
                    actorId: actor.id,
                    action: "listing.remove",
                    targetType: "listing",
                    targetId: listingId,
                    details: { reason, previousStatus: listing.status }
                },
                tx
            );
            return { sellerId: listing.sellerId, title: listing.title };
        });

        realtime.emitAuctionEnded({
            listingId,
            status: "ended",
            currentPrice: null,
            serverNow: Date.now()
        });
        await this.notifications.dispatch({
            userId: removed.sellerId,
            type: "listing_rejected",
            title: "Your listing was removed",
            body: `"${removed.title}" was removed by staff. Reason: ${reason}`,
            data: { listingId, url: `/listings/${listingId}` },
            ctaLabel: "View listing"
        });
    }
}

export type { BidRow };
