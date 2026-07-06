"use client";

import { Activity, Crown, Users, Zap } from "lucide-react";
import { timeAgo } from "@/lib/format";
import { formatPrice } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LiveBadge, useLiveAuction } from "@/components/listings/live-auction";

/** Masked leaderboard that updates in place as bids arrive. */
export function LiveBidLeaderboard() {
  const { leaderboard, myAlias, viewers } = useLiveAuction();

  return (
    <Card id="bidders">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="size-4" aria-hidden />
          Bidders ({leaderboard.length})
          <LiveBadge className="ml-1" />
          {viewers !== null && viewers > 0 && (
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {viewers} watching
            </span>
          )}
        </CardTitle>
        <CardDescription>
          Identities are anonymised. Each bidder appears once with their
          current standing — private maximums stay hidden.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-0">
        {leaderboard.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            No bids yet — be the first.
          </p>
        ) : (
          leaderboard.map((bidder) => {
            const isYou = myAlias !== null && bidder.bidderAlias === myAlias;
            return (
              <div
                key={bidder.bidderAlias}
                className={cn(
                  "flex flex-wrap items-center gap-x-3 gap-y-1 border-b py-2.5 text-sm last:border-b-0",
                  bidder.isLeading && "font-medium",
                )}
              >
                <span className={cn(isYou && "text-primary")}>
                  {isYou ? "You" : bidder.bidderAlias}
                </span>
                {bidder.isLeading && (
                  <Badge className="gap-1">
                    <Crown className="size-3" aria-hidden />
                    Leading
                  </Badge>
                )}
                <span className="ml-auto tabular-nums">
                  {formatPrice(bidder.amount)}
                </span>
                <span className="w-20 text-right text-xs text-muted-foreground">
                  {bidder.lastBidAt ? timeAgo(bidder.lastBidAt) : ""}
                </span>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

/** Chronological ticker of the most recent bids on this auction. */
export function LiveTicker() {
  const { ticker, myAlias } = useLiveAuction();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="size-4" aria-hidden />
          Live activity
          <LiveBadge className="ml-1" />
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-0">
        {ticker.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            Waiting for the next bid…
          </p>
        ) : (
          ticker.map((tick, index) => {
            const isYou = myAlias !== null && tick.bidderAlias === myAlias;
            return (
              <div
                key={`${tick.at}-${index}`}
                className="flex items-center gap-2 border-b py-2 text-sm last:border-b-0"
              >
                <span className={cn("font-medium", isYou && "text-primary")}>
                  {isYou ? "You" : tick.bidderAlias}
                </span>
                {tick.isAuto && (
                  <Badge variant="secondary" className="gap-1">
                    <Zap className="size-3" aria-hidden />
                    auto
                  </Badge>
                )}
                <span className="text-muted-foreground">bid</span>
                <span className="tabular-nums">{formatPrice(tick.amount)}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {timeAgo(tick.at)}
                </span>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
