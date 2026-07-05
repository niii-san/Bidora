import Link from "next/link";
import { Bot, Gavel } from "lucide-react";
import { ApiPagination } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Bid, formatPrice } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Masked public bid history. Bidder identities are stable per-listing
 * pseudonyms; only the viewer's own rows are marked. */
export function BidHistory({
  listingId,
  bids,
  pagination,
}: {
  listingId: string;
  bids: Bid[];
  pagination: ApiPagination | null;
}) {
  return (
    <Card id="bid-history">
      <CardHeader>
        <CardTitle className="text-base">
          Bid history{pagination ? ` (${pagination.total})` : ""}
        </CardTitle>
        <CardDescription>
          Bidder identities are anonymised. Automatic bids are placed by
          the system on a bidder&apos;s behalf, up to their private
          maximum.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-0">
        {bids.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            No bids yet — be the first.
          </p>
        ) : (
          bids.map((bid, index) => (
            <div
              key={bid.id}
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1 border-b py-2.5 text-sm last:border-b-0",
                index === 0 && "font-medium"
              )}
            >
              <Gavel
                className="size-3.5 text-muted-foreground"
                aria-hidden
              />
              <span className={cn(bid.isYou && "text-primary")}>
                {bid.isYou ? "You" : bid.bidderAlias}
              </span>
              {bid.isAuto && (
                <Badge variant="secondary" className="gap-1 text-[10px]">
                  <Bot className="size-3" aria-hidden />
                  auto
                </Badge>
              )}
              <span className="ml-auto tabular-nums">
                {formatPrice(bid.amount)}
              </span>
              <span className="w-36 text-right text-xs text-muted-foreground">
                {formatDateTime(bid.createdAt)}
              </span>
            </div>
          ))
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-3">
            {pagination.hasPrev ? (
              <Button variant="outline" size="sm" asChild>
                <Link
                  href={`/listings/${listingId}?bidsPage=${pagination.page - 1}#bid-history`}
                >
                  Newer
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Newer
              </Button>
            )}
            <span className="text-xs text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            {pagination.hasNext ? (
              <Button variant="outline" size="sm" asChild>
                <Link
                  href={`/listings/${listingId}?bidsPage=${pagination.page + 1}#bid-history`}
                >
                  Older
                </Link>
              </Button>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Older
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
