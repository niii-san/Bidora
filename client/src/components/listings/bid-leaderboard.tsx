import { Crown, Users } from "lucide-react";
import { timeAgo } from "@/lib/format";
import { LeaderboardEntry, formatPrice } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** One masked row per bidder — their standing amount, never anyone's
 * private maximum. */
export function BidLeaderboard({ bidders }: { bidders: LeaderboardEntry[] }) {
  return (
    <Card id="bidders">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="size-4" aria-hidden />
          Bidders ({bidders.length})
        </CardTitle>
        <CardDescription>
          Identities are anonymised. Each bidder appears once with their
          current standing — private maximums stay hidden.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-0">
        {bidders.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            No bids yet — be the first.
          </p>
        ) : (
          bidders.map((bidder) => (
            <div
              key={bidder.bidderAlias}
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1 border-b py-2.5 text-sm last:border-b-0",
                bidder.isLeading && "font-medium"
              )}
            >
              <span className={cn(bidder.isYou && "text-primary")}>
                {bidder.isYou ? "You" : bidder.bidderAlias}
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
                {timeAgo(bidder.lastBidAt)}
              </span>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
