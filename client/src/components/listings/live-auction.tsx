"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { io, type Socket } from "socket.io-client";
import { Gavel, Trophy, TriangleAlert, Users } from "lucide-react";
import { getRealtimeTicketAction } from "@/lib/actions/realtime";
import { LeaderboardEntry, formatPrice } from "@/lib/types";
import {
  AuctionBidTickEvent,
  AuctionEndedEvent,
  AuctionSnapshotEvent,
  AuctionUpdateEvent,
  AuctionViewersEvent,
  RtLeaderboardEntry,
} from "@/lib/realtime-events";
import { cn } from "@/lib/utils";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "http://localhost:8080";
const MAX_TICKS = 12;

interface AuctionNotice {
  kind: "outbid" | "won";
  amount?: number;
}

interface LiveAuctionState {
  enabled: boolean;
  connected: boolean;
  myAlias: string | null;
  leaderboard: RtLeaderboardEntry[];
  ticker: AuctionBidTickEvent[];
  viewers: number | null;
  currentPrice: number | null;
  bidCount: number;
  bidderCount: number;
  endsAt: string | null;
  ended: AuctionEndedEvent | null;
  /** serverNow − clientNow (ms); add to Date.now() for the server clock */
  clockOffset: number;
  notice: AuctionNotice | null;
  dismissNotice: () => void;
}

const LiveAuctionContext = createContext<LiveAuctionState | null>(null);

export function useLiveAuction(): LiveAuctionState {
  const ctx = useContext(LiveAuctionContext);
  if (!ctx) throw new Error("useLiveAuction must be used within LiveAuctionProvider");
  return ctx;
}

function toRtEntries(entries: LeaderboardEntry[]): RtLeaderboardEntry[] {
  return entries.map((entry) => ({
    bidderAlias: entry.bidderAlias,
    amount: entry.amount,
    isLeading: entry.isLeading,
    lastBidAt: entry.lastBidAt,
  }));
}

export function LiveAuctionProvider({
  listingId,
  enabled,
  initial,
  children,
}: {
  listingId: string;
  enabled: boolean;
  initial: {
    leaderboard: LeaderboardEntry[];
    currentPrice: number | null;
    bidCount: number;
    bidderCount: number;
    endsAt: string | null;
  };
  children: React.ReactNode;
}) {
  const myAlias = useMemo(
    () => initial.leaderboard.find((entry) => entry.isYou)?.bidderAlias ?? null,
    [initial.leaderboard],
  );

  const [connected, setConnected] = useState(false);
  const [leaderboard, setLeaderboard] = useState<RtLeaderboardEntry[]>(() =>
    toRtEntries(initial.leaderboard),
  );
  const [ticker, setTicker] = useState<AuctionBidTickEvent[]>([]);
  const [viewers, setViewers] = useState<number | null>(null);
  const [currentPrice, setCurrentPrice] = useState(initial.currentPrice);
  const [bidCount, setBidCount] = useState(initial.bidCount);
  const [bidderCount, setBidderCount] = useState(initial.bidderCount);
  const [endsAt, setEndsAt] = useState(initial.endsAt);
  const [ended, setEnded] = useState<AuctionEndedEvent | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [notice, setNotice] = useState<AuctionNotice | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let socket: Socket | null = null;

    const syncClock = (serverNow: number) =>
      setClockOffset(serverNow - Date.now());

    (async () => {
      const ticket = await getRealtimeTicketAction();
      if (disposed) return;

      socket = io(WS_URL, {
        auth: ticket ? { ticket } : {},
        withCredentials: true,
      });
      socketRef.current = socket;

      // fires on first connect and every reconnect → always re-join and
      // let the fresh snapshot resync the leaderboard, viewers and clock
      socket.on("connect", () => {
        setConnected(true);
        socket?.emit("auction:join", listingId);
      });
      socket.on("disconnect", () => setConnected(false));

      socket.on("auction:snapshot", (payload: AuctionSnapshotEvent) => {
        if (payload.listingId !== listingId) return;
        if (payload.leaderboard.length > 0) setLeaderboard(payload.leaderboard);
        setViewers(payload.viewers);
        syncClock(payload.serverNow);
      });

      socket.on("auction:update", (payload: AuctionUpdateEvent) => {
        if (payload.listingId !== listingId) return;
        setLeaderboard(payload.leaderboard);
        setCurrentPrice(payload.currentPrice);
        setBidCount(payload.bidCount);
        setBidderCount(payload.bidderCount);
        setEndsAt(payload.endsAt);
        syncClock(payload.serverNow);
      });

      socket.on("auction:bid", (payload: AuctionBidTickEvent) => {
        if (payload.listingId !== listingId) return;
        setTicker((prev) => [payload, ...prev].slice(0, MAX_TICKS));
      });

      socket.on("auction:viewers", (payload: AuctionViewersEvent) => {
        if (payload.listingId !== listingId) return;
        setViewers(payload.count);
      });

      socket.on("auction:ended", (payload: AuctionEndedEvent) => {
        if (payload.listingId !== listingId) return;
        setEnded(payload);
        setCurrentPrice(payload.currentPrice);
        syncClock(payload.serverNow);
      });

      socket.on("you:outbid", (payload: { listingId: string }) => {
        if (payload.listingId === listingId) setNotice({ kind: "outbid" });
      });
      socket.on(
        "you:won",
        (payload: { listingId: string; amount?: number }) => {
          if (payload.listingId === listingId)
            setNotice({ kind: "won", amount: payload.amount });
        },
      );
    })();

    return () => {
      disposed = true;
      if (socket) {
        socket.emit("auction:leave", listingId);
        socket.disconnect();
      }
      socketRef.current = null;
    };
  }, [enabled, listingId]);

  const value: LiveAuctionState = {
    enabled,
    connected,
    myAlias,
    leaderboard,
    ticker,
    viewers,
    currentPrice,
    bidCount,
    bidderCount,
    endsAt,
    ended,
    clockOffset,
    notice,
    dismissNotice: () => setNotice(null),
  };

  return (
    <LiveAuctionContext.Provider value={value}>
      {children}
    </LiveAuctionContext.Provider>
  );
}

/** Small pulsing "LIVE" chip shown once the socket is connected. */
export function LiveBadge({ className }: { className?: string }) {
  const { enabled, connected } = useLiveAuction();
  if (!enabled || !connected) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary",
        className,
      )}
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-primary" />
      </span>
      Live
    </span>
  );
}

/** The headline current price, updated live. */
export function LivePrice({ className }: { className?: string }) {
  const { currentPrice } = useLiveAuction();
  return <span className={className}>{formatPrice(currentPrice)}</span>;
}

/** "N bidders" with a live viewer count when connected. */
export function LiveStats() {
  const { bidderCount, viewers } = useLiveAuction();
  return (
    <div className="grid justify-items-end gap-0.5 text-sm text-muted-foreground">
      <span>
        <Gavel className="mr-1 inline size-4" aria-hidden />
        {bidderCount} bidder{bidderCount === 1 ? "" : "s"}
      </span>
      {viewers !== null && viewers > 0 && (
        <span className="text-xs">
          <Users className="mr-1 inline size-3.5" aria-hidden />
          {viewers} watching now
        </span>
      )}
    </div>
  );
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return "Ended";
  const total = Math.floor(ms / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function computeCountdown(
  endsAt: string | null,
  clockOffset: number,
  ended: boolean,
): string {
  if (ended || !endsAt) return "Ended";
  return formatRemaining(new Date(endsAt).getTime() - (Date.now() + clockOffset));
}

/** Countdown driven by the server clock (offset), resyncing on reconnect
 *  and jumping when an anti-snipe extension moves the end time. */
export function LiveCountdown() {
  const { endsAt, clockOffset, ended } = useLiveAuction();
  const [label, setLabel] = useState(() =>
    computeCountdown(endsAt, clockOffset, Boolean(ended)),
  );

  useEffect(() => {
    const tick = () =>
      setLabel(computeCountdown(endsAt, clockOffset, Boolean(ended)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt, clockOffset, ended]);

  return <>{label}</>;
}

/** Fixed toast-like banner for personal pushes (outbid / won). */
export function AuctionNotice() {
  const { notice, dismissNotice } = useLiveAuction();

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(dismissNotice, notice.kind === "won" ? 12000 : 8000);
    return () => clearTimeout(id);
  }, [notice, dismissNotice]);

  if (!notice) return null;
  const won = notice.kind === "won";

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-sm items-start gap-3 rounded-lg border bg-card p-4 shadow-lg sm:inset-x-auto sm:right-4">
      <span
        className={cn(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
          won ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
        )}
      >
        {won ? (
          <Trophy className="size-4" aria-hidden />
        ) : (
          <TriangleAlert className="size-4" aria-hidden />
        )}
      </span>
      <div className="grid gap-0.5 text-sm">
        <p className="font-medium">
          {won ? "You won this auction!" : "You've been outbid"}
        </p>
        <p className="text-muted-foreground">
          {won
            ? notice.amount
              ? `Winning bid ${formatPrice(notice.amount)}. Check your wallet.`
              : "Congratulations — check your wallet."
            : "Someone placed a higher maximum. Raise yours to take the lead."}
        </p>
      </div>
      <button
        type="button"
        onClick={dismissNotice}
        className="ml-auto text-lg leading-none text-muted-foreground hover:text-foreground"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
