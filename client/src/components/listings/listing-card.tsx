import Link from "next/link";
import { Gavel, ImageOff, MapPin, Timer } from "lucide-react";
import { CONDITION_LABELS, Listing, formatPrice } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { isEndingSoon, timeLeft } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { WatchButton } from "@/components/listings/watch-button";
import { cn } from "@/lib/utils";

export function ListingCard({ listing }: { listing: Listing }) {
  const cover = listing.images[0];
  const coverSrc = cover ? mediaUrl(cover.thumbnailUrl) : null;

  // urgency cue: active auction with under an hour left
  const endingSoon =
    listing.status === "active" && isEndingSoon(listing.endsAt);

  return (
    <Link href={`/listings/${listing.id}`} className="group">
      <Card className="h-full gap-0 overflow-hidden py-0 shadow-soft transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-elevated">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          {coverSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverSrc}
              alt=""
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <ImageOff className="size-8" aria-hidden />
            </div>
          )}
          {listing.condition && (
            <Badge
              variant="secondary"
              className="absolute top-2 left-2 bg-background/90 backdrop-blur-sm"
            >
              {CONDITION_LABELS[listing.condition]}
            </Badge>
          )}
          {endingSoon && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-destructive/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              <Timer className="size-3" aria-hidden />
              Ending soon
            </span>
          )}
          {listing.watched !== null && (
            <WatchButton
              listingId={listing.id}
              initialWatched={listing.watched}
            />
          )}
        </div>

        <CardContent className="grid gap-2 p-4">
          <h3 className="line-clamp-2 text-sm font-medium leading-5">
            {listing.title}
          </h3>

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-semibold text-primary">
              {formatPrice(listing.currentPrice)}
            </span>
            {listing.buyNowPrice !== null && (
              <span className="text-xs text-muted-foreground">
                Buy now {formatPrice(listing.buyNowPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Gavel className="size-3.5" aria-hidden />
              {listing.bidCount} bid{listing.bidCount === 1 ? "" : "s"}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1",
                endingSoon && "font-medium text-destructive"
              )}
            >
              <Timer className="size-3.5" aria-hidden />
              {timeLeft(listing.endsAt)}
            </span>
          </div>

          {listing.location && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden />
              {listing.location}
            </span>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
