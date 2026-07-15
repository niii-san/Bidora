import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Gavel,
  Info,
  MapPin,
  ShieldCheck,
  Star,
  Timer,
  Trophy,
  Truck,
  Zap,
} from "lucide-react";
import {
  getBidders,
  getListing,
  getSimilarListings,
  getWatchState,
} from "@/lib/listings";
import { getCurrentUser } from "@/lib/auth";
import { fetchListingQuestionsAction } from "@/lib/actions/messaging";
import { ListingQa } from "@/components/messaging/listing-qa";
import { ReportDialog } from "@/components/reports/report-dialog";
import { RemoveListingButton } from "@/components/admin/remove-listing-button";
import {
  CONDITION_LABELS,
  LISTING_STATUS_LABELS,
  SHIPPING_METHOD_LABELS,
  Listing,
  formatPrice,
} from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { formatDateTime } from "@/lib/format";
import { ImageGallery } from "@/components/listings/image-gallery";
import { BidPanel } from "@/components/listings/bid-panel";
import { ListingCard } from "@/components/listings/listing-card";
import { WatchButton } from "@/components/listings/watch-button";
import {
  AuctionNotice,
  LiveAuctionProvider,
  LiveCountdown,
  LivePrice,
  LiveStats,
} from "@/components/listings/live-auction";
import {
  LiveBidLeaderboard,
  LiveTicker,
} from "@/components/listings/live-bid-leaderboard";
import { VerifiedBadge } from "@/components/verified-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);
  return { title: listing ? listing.title : "Listing not found" };
}

function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

function shippingSummary(listing: Listing): string {
  if (!listing.shippingMethod) return "—";
  let summary = SHIPPING_METHOD_LABELS[listing.shippingMethod];
  if (listing.shippingMethod !== "pickup" && listing.shippingPayer) {
    summary += ` · ${listing.shippingPayer === "buyer" ? "buyer" : "seller"} pays`;
    if (listing.shippingCost !== null && listing.shippingPayer === "buyer") {
      summary += ` (~${formatPrice(listing.shippingCost)})`;
    }
  }
  return summary;
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [listing, user, bidData, watchState, similar, questions] =
    await Promise.all([
      getListing(id),
      getCurrentUser(),
      getBidders(id),
      getWatchState(id),
      getSimilarListings(id),
      fetchListingQuestionsAction(id),
    ]);
  if (!listing) notFound();

  const isOwner = user?.id === listing.seller.id;
  const isStaff = user?.role === "admin" || user?.role === "moderator";
  const seller = listing.seller;
  const sellerAvatar = mediaUrl(seller.avatarUrl);
  const isLive = listing.status === "active";
  const { bidders, context } = bidData;
  const bidderCount = context?.bidderCount ?? bidders.length;
  const wonByViewer =
    listing.status === "sold" && context !== null && context.isLeading;

  return (
    <div className="grid gap-6">
      {isOwner && (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>
            This is your listing — status:{" "}
            {LISTING_STATUS_LABELS[listing.status]}
          </AlertTitle>
          {listing.rejectionReason && (
            <AlertDescription>
              Moderator feedback: {listing.rejectionReason}
            </AlertDescription>
          )}
        </Alert>
      )}

      {wonByViewer && (
        <Alert className="border-primary/30 text-primary">
          <Trophy aria-hidden />
          <AlertTitle>
            You won this auction for {formatPrice(listing.currentPrice)} —
            congratulations!
          </AlertTitle>
          <AlertDescription>
            Contact the seller to arrange payment and delivery.
          </AlertDescription>
        </Alert>
      )}

      <LiveAuctionProvider
        listingId={listing.id}
        enabled={isLive}
        initial={{
          leaderboard: bidders,
          currentPrice: listing.currentPrice,
          bidCount: listing.bidCount,
          bidderCount,
          endsAt: listing.endsAt,
        }}
      >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="grid content-start gap-6">
          <ImageGallery images={listing.images} title={listing.title} />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 whitespace-pre-line">
                {listing.description}
              </p>
            </CardContent>
          </Card>

          <LiveBidLeaderboard />

          {isLive && <LiveTicker />}

          {isStaff && (
            <p className="text-xs text-muted-foreground">
              Staff:{" "}
              <Link
                href={`/admin/listings/${listing.id}/bids`}
                className="text-primary underline-offset-4 hover:underline"
              >
                view unmasked bid history
              </Link>
            </p>
          )}
        </div>

        <div className="grid content-start gap-4">
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {listing.condition && (
                <Badge variant="secondary">
                  {CONDITION_LABELS[listing.condition]}
                </Badge>
              )}
              {listing.category && (
                <Link
                  href={`/listings?category=${listing.category.slug}`}
                  className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                >
                  {listing.category.name}
                </Link>
              )}
            </div>
            <h1 className="font-display text-3xl leading-tight tracking-tight">
              {listing.title}
            </h1>
          </div>

          <Card>
            <CardContent className="grid gap-4 pt-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">
                    {listing.status === "sold"
                      ? "Sold for"
                      : listing.bidCount > 0
                        ? "Current bid"
                        : "Starting bid"}
                  </p>
                  <LivePrice className="text-3xl font-semibold text-primary" />
                </div>
                <div className="grid justify-items-end gap-1 text-right">
                  <LiveStats />
                  {isLive && (
                    <p className="text-sm font-medium">
                      <Timer className="mr-1 inline size-4" aria-hidden />
                      <LiveCountdown /> left
                    </p>
                  )}
                </div>
              </div>

              {listing.hasReserve && (
                <p className="text-xs text-muted-foreground">
                  {listing.reserveMet
                    ? "Reserve price met"
                    : "Reserve price not met yet"}
                </p>
              )}

              {isLive ? (
                <div className="grid gap-3">
                  {!user ? (
                    <Button size="lg" asChild className="h-11">
                      <Link href="/login">
                        <Gavel className="size-4" aria-hidden />
                        Sign in to bid
                      </Link>
                    </Button>
                  ) : isOwner ? (
                    <p className="text-center text-xs text-muted-foreground">
                      This is your auction — sellers cannot bid on their own
                      listings.
                    </p>
                  ) : context ? (
                    <BidPanel listingId={listing.id} context={context} />
                  ) : null}
                  {listing.buyNowPrice !== null && (
                    <div className="grid gap-1">
                      <Button
                        size="lg"
                        variant="outline"
                        disabled
                        className="h-11"
                      >
                        <Zap className="size-4" aria-hidden />
                        Buy now for {formatPrice(listing.buyNowPrice)}
                      </Button>
                      <p className="text-center text-xs text-muted-foreground">
                        Buy-now checkout is coming soon.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <Badge variant="secondary" className="justify-center py-2">
                  {LISTING_STATUS_LABELS[listing.status]}
                </Badge>
              )}

              {user && !isOwner && (
                <WatchButton
                  listingId={listing.id}
                  initialWatched={watchState.watched}
                  initialCount={watchState.watcherCount}
                  variant="full"
                  className="w-full"
                />
              )}

              {listing.antiSnipeWindowSecs !== null && (
                <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  Anti-sniping: bids in the last{" "}
                  {Math.round(listing.antiSnipeWindowSecs / 60)} min extend the
                  auction by {Math.round((listing.antiSnipeExtensionSecs ?? 0) / 60)}{" "}
                  min.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="grid gap-3 pt-6 text-sm">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-muted-foreground" aria-hidden />
                <span>{listing.location ?? "—"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="size-4 text-muted-foreground" aria-hidden />
                <span>{shippingSummary(listing)}</span>
              </div>
              {listing.endsAt && (
                <div className="flex items-center gap-2">
                  <Timer className="size-4 text-muted-foreground" aria-hidden />
                  <span>
                    {isLive ? "Ends" : "Ended"} {formatDateTime(listing.endsAt)}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Seller</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Link
                href={`/users/${seller.id}`}
                className="flex items-center gap-3"
              >
                <Avatar className="size-11 border">
                  {sellerAvatar && <AvatarImage src={sellerAvatar} alt="" />}
                  <AvatarFallback className="bg-accent text-accent-foreground font-semibold">
                    {initials(seller.fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {seller.fullName}
                    {seller.sellerVerified && <VerifiedBadge />}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    <Star className="mr-0.5 inline size-3" aria-hidden />
                    {seller.ratingAverage !== null
                      ? `${seller.ratingAverage} / 5 (${seller.ratingCount})`
                      : "No ratings yet"}{" "}
                    · {seller.completedTransactionCount} sales
                  </span>
                </div>
              </Link>
              <Separator />
              <Button variant="outline" size="sm" asChild>
                <Link href={`/users/${seller.id}`}>View profile</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
        <AuctionNotice />
      </LiveAuctionProvider>

      <ListingQa
        listingId={listing.id}
        initialQuestions={questions}
        canAsk={Boolean(user) && !isOwner}
        isSeller={isOwner}
      />

      {(user && !isOwner) || isStaff ? (
        <div className="flex justify-end gap-2">
          {isStaff &&
            !["ended", "sold", "cancelled"].includes(listing.status) && (
              <RemoveListingButton listingId={listing.id} />
            )}
          {user && !isOwner && (
            <ReportDialog
              targetType="listing"
              targetId={listing.id}
              label="this listing"
            />
          )}
        </div>
      ) : null}

      {similar.length > 0 && (
        <section className="grid gap-4">
          <h2 className="text-lg font-semibold tracking-tight">
            Similar items
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {similar.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
