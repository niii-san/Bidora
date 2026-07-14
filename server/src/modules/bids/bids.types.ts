import { DrizzleDB, pgSchema } from "../../db";

export type BidRow = typeof pgSchema.bidsTable.$inferSelect;

/** A drizzle handle that works inside or outside a transaction. */
export type DbClient =
    | DrizzleDB
    | Parameters<Parameters<DrizzleDB["transaction"]>[0]>[0];

/** Public leaderboard row — one entry per bidder, identity masked. */
export interface LeaderboardEntry {
    bidderAlias: string;
    isYou: boolean;
    /** the bidder's highest visible amount (never their private max) */
    amount: number;
    isLeading: boolean;
    lastBidAt: Date;
}

/** Staff view — real identity, private ceiling, retraction state. */
export interface StaffBid {
    id: string;
    seq: number;
    bidder: { id: string; fullName: string; emailAddress: string };
    amount: number;
    maxAmount: number | null;
    isAuto: boolean;
    status: BidRow["status"];
    retractedAt: Date | null;
    retractionReason: string | null;
    createdAt: Date;
}

export interface BidFlagView {
    id: string;
    listing: { id: string; title: string };
    bidder: { id: string; fullName: string };
    seller: { id: string; fullName: string };
    reason: "shared_ip";
    status: "open" | "reviewed";
    createdAt: Date;
}

/** The viewer-specific bidding state of one listing. */
export interface BidContext {
    listingId: string;
    currentPrice: number | null;
    bidCount: number;
    /** distinct bidders standing in the auction */
    bidderCount: number;
    endsAt: Date | null;
    /** null when the auction is not open for bids */
    minNextBid: number | null;
    hasReserve: boolean;
    reserveMet: boolean | null;
    isLeading: boolean;
    /** the viewer's own proxy ceiling on this listing */
    myMaxAmount: number | null;
    /** the viewer's spendable wallet balance; null when anonymous */
    myAvailable: number | null;
}
