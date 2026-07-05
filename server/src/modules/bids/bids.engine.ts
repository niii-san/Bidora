import {
    BidIncrementTier,
    resolveIncrement
} from "../bid-increments/bid-increments.service";

export interface EngineState {
    startingPrice: number;
    /** Hidden reserve — a leader whose ceiling covers it is bid straight
     * up to it, eBay-style. */
    reservePrice: number | null;
    currentPrice: number;
    leaderId: string | null;
    /** The leader's private ceiling. */
    leaderMax: number | null;
}

/** The price jumps to the reserve as soon as the leader's ceiling covers
 * it; below that the reserve exerts no pull (and stays hidden). */
function withReserveFloor(
    price: number,
    leaderMax: number,
    reservePrice: number | null
): number {
    if (reservePrice !== null && leaderMax >= reservePrice) {
        return Math.max(price, reservePrice);
    }
    return price;
}

/** One visible row of bid history produced by a submission. */
export interface BidEvent {
    bidderId: string;
    amount: number;
    maxAmount: number | null;
    isAuto: boolean;
}

export type SubmissionOutcome =
    | {
          accepted: true;
          events: BidEvent[];
          state: EngineState;
          leaderChanged: boolean;
          priceChanged: boolean;
      }
    | { accepted: false; minAcceptable: number };

/** Minimum amount the next challenger must offer. */
export function minNextBid(
    state: EngineState,
    tiers: BidIncrementTier[]
): number {
    if (state.leaderId === null) return state.startingPrice;
    return state.currentPrice + resolveIncrement(tiers, state.currentPrice);
}

/**
 * Applies one max-bid submission to the auction (eBay proxy model): the
 * submitted amount is a private ceiling and the visible price only rises
 * to the minimum needed to keep the strongest ceiling in front. Ties keep
 * the earlier bidder. Pure — shared by live placement and the
 * post-retraction replay so the two can never disagree.
 */
export function applySubmission(
    state: EngineState,
    bidderId: string,
    maxAmount: number,
    tiers: BidIncrementTier[]
): SubmissionOutcome {
    // first bid opens the auction at the starting price
    if (state.leaderId === null || state.leaderMax === null) {
        if (maxAmount < state.startingPrice) {
            return { accepted: false, minAcceptable: state.startingPrice };
        }
        const openingPrice = withReserveFloor(
            state.startingPrice,
            maxAmount,
            state.reservePrice
        );
        return {
            accepted: true,
            events: [
                { bidderId, amount: openingPrice, maxAmount, isAuto: false }
            ],
            state: {
                ...state,
                currentPrice: openingPrice,
                leaderId: bidderId,
                leaderMax: maxAmount
            },
            leaderChanged: true,
            priceChanged: true
        };
    }

    // the leader raising their own ceiling — the price only moves if the
    // new ceiling now covers the reserve
    if (bidderId === state.leaderId) {
        if (maxAmount <= state.leaderMax) {
            return { accepted: false, minAcceptable: state.leaderMax + 1 };
        }
        const raisedPrice = withReserveFloor(
            state.currentPrice,
            maxAmount,
            state.reservePrice
        );
        return {
            accepted: true,
            events: [
                { bidderId, amount: raisedPrice, maxAmount, isAuto: false }
            ],
            state: {
                ...state,
                currentPrice: raisedPrice,
                leaderMax: maxAmount
            },
            leaderChanged: false,
            priceChanged: raisedPrice > state.currentPrice
        };
    }

    const minNext = minNextBid(state, tiers);
    if (maxAmount < minNext) {
        return { accepted: false, minAcceptable: minNext };
    }

    if (maxAmount > state.leaderMax) {
        // challenger takes the lead; the outgoing leader's proxy defends
        // up to its ceiling on the way
        const events: BidEvent[] = [];
        if (state.leaderMax > state.currentPrice) {
            events.push({
                bidderId: state.leaderId,
                amount: state.leaderMax,
                maxAmount: null,
                isAuto: true
            });
        }
        const price = withReserveFloor(
            Math.min(
                state.leaderMax + resolveIncrement(tiers, state.leaderMax),
                maxAmount
            ),
            maxAmount,
            state.reservePrice
        );
        events.push({ bidderId, amount: price, maxAmount, isAuto: false });
        return {
            accepted: true,
            events,
            state: {
                ...state,
                currentPrice: price,
                leaderId: bidderId,
                leaderMax: maxAmount
            },
            leaderChanged: true,
            priceChanged: true
        };
    }

    // the standing leader's proxy instantly outbids the challenger (an
    // equal ceiling keeps the earlier bidder in front)
    const price = Math.min(
        maxAmount + resolveIncrement(tiers, maxAmount),
        state.leaderMax
    );
    return {
        accepted: true,
        events: [
            { bidderId, amount: maxAmount, maxAmount, isAuto: false },
            {
                bidderId: state.leaderId,
                amount: price,
                maxAmount: null,
                isAuto: true
            }
        ],
        state: { ...state, currentPrice: price },
        leaderChanged: false,
        priceChanged: true
    };
}
