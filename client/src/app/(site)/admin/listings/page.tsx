import type { Metadata } from "next";
import Link from "next/link";
import { ImageOff, Inbox } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { CONDITION_LABELS, Listing, formatPrice } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { formatDateTime } from "@/lib/format";
import {
  approveListingModerationAction,
  rejectListingModerationAction,
} from "@/lib/actions/admin";
import { ReviewActions } from "@/components/admin/review-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Listing review" };

export default async function ListingModerationPage() {
  const res = await apiFetch<{ listings: Listing[] }>("/admin/listings");
  const listings = res.ok ? (res.data?.listings ?? []) : [];

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Listings submitted while pre-moderation is on. Approving publishes
        them (or schedules them); rejecting sends them back to the seller
        with your reason.
      </p>

      {listings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <Inbox className="size-10 text-muted-foreground" aria-hidden />
          <p className="text-sm text-muted-foreground">
            The review queue is empty.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {listings.map((listing) => {
            const cover = listing.images[0];
            const coverSrc = cover ? mediaUrl(cover.thumbnailUrl) : null;
            return (
              <Card key={listing.id}>
                <CardContent className="flex flex-wrap items-center gap-4 py-4">
                  <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {coverSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverSrc}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-muted-foreground">
                        <ImageOff className="size-5" aria-hidden />
                      </div>
                    )}
                  </div>

                  <div className="grid min-w-0 flex-1 gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/listings/${listing.id}`}
                        className="text-sm font-medium hover:underline"
                      >
                        {listing.title}
                      </Link>
                      {listing.condition && (
                        <Badge variant="secondary">
                          {CONDITION_LABELS[listing.condition]}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatPrice(listing.startingPrice)} start
                      {listing.buyNowPrice !== null &&
                        ` · ${formatPrice(listing.buyNowPrice)} Buy-Now`}{" "}
                      · by{" "}
                      <Link
                        href={`/users/${listing.seller.id}`}
                        className="hover:underline"
                      >
                        {listing.seller.fullName}
                      </Link>{" "}
                      · submitted {formatDateTime(listing.createdAt)}
                    </p>
                  </div>

                  <ReviewActions
                    approveAction={approveListingModerationAction.bind(
                      null,
                      listing.id
                    )}
                    rejectAction={rejectListingModerationAction.bind(
                      null,
                      listing.id
                    )}
                    rejectPlaceholder="What must the seller fix?"
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
