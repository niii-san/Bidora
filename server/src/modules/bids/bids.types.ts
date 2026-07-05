import { DrizzleDB, pgSchema } from "../../db";

export type BidRow = typeof pgSchema.bidsTable.$inferSelect;

/** A drizzle handle that works inside or outside a transaction. */
export type DbClient =
    | DrizzleDB
    | Parameters<Parameters<DrizzleDB["transaction"]>[0]>[0];

/** Public history entry — bidder identity is always masked. */
export interface PublicBid {
    id: string;
    bidderAlias: string;
    isYou: boolean;
    amount: number;
    isAuto: boolean;
    createdAt: Date;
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

/** The viewer-specific bidding state of one listing. */
export interface BidContext {
    listingId: string;
    currentPrice: number | null;
    bidCount: number;
    endsAt: Date | null;
    /** null when the auction is not open for bids */
    minNextBid: number | null;
    hasReserve: boolean;
    reserveMet: boolean | null;
    isLeading: boolean;
    /** the viewer's own proxy ceiling on this listing */
    myMaxAmount: number | null;
}
