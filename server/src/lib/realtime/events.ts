// Wire shapes shared by the gateway and its emitters. Dates are ISO
// strings and `serverNow` is epoch ms so clients can sync their clock.

export interface RtLeaderboardEntry {
    bidderAlias: string;
    amount: number;
    isLeading: boolean;
    lastBidAt: string | null;
}

export interface AuctionUpdatePayload {
    listingId: string;
    currentPrice: number | null;
    bidCount: number;
    bidderCount: number;
    endsAt: string | null;
    leaderboard: RtLeaderboardEntry[];
    serverNow: number;
}

export interface AuctionBidTick {
    listingId: string;
    bidderAlias: string;
    amount: number;
    isAuto: boolean;
    at: string;
}

export interface AuctionEndedPayload {
    listingId: string;
    status: "sold" | "ended";
    currentPrice: number | null;
    serverNow: number;
}

export interface AuctionSnapshotPayload {
    listingId: string;
    leaderboard: RtLeaderboardEntry[];
    viewers: number;
    serverNow: number;
}
