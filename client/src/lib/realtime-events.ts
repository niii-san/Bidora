// Socket.IO wire shapes — mirror server/src/lib/realtime/events.ts.

export interface RtLeaderboardEntry {
  bidderAlias: string;
  amount: number;
  isLeading: boolean;
  lastBidAt: string | null;
}

export interface AuctionSnapshotEvent {
  listingId: string;
  leaderboard: RtLeaderboardEntry[];
  viewers: number;
  serverNow: number;
}

export interface AuctionUpdateEvent {
  listingId: string;
  currentPrice: number | null;
  bidCount: number;
  bidderCount: number;
  endsAt: string | null;
  leaderboard: RtLeaderboardEntry[];
  serverNow: number;
}

export interface AuctionBidTickEvent {
  listingId: string;
  bidderAlias: string;
  amount: number;
  isAuto: boolean;
  at: string;
}

export interface AuctionViewersEvent {
  listingId: string;
  count: number;
}

export interface AuctionEndedEvent {
  listingId: string;
  status: "sold" | "ended";
  currentPrice: number | null;
  serverNow: number;
}
