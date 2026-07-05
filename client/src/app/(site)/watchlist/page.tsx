import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { getWatchlist } from "@/lib/listings";
import { ListingCard } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Watchlist" };

export default async function WatchlistPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const page = typeof raw.page === "string" ? raw.page : undefined;
  const { listings, pagination } = await getWatchlist({ page });

  function pageHref(target: number): string {
    return target > 1 ? `/watchlist?page=${target}` : "/watchlist";
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Heart className="size-6 text-primary" aria-hidden />
          Your watchlist
        </h1>
        <p className="mt-1 text-muted-foreground">
          {pagination
            ? `${pagination.total} saved auction${pagination.total === 1 ? "" : "s"}`
            : "Auctions you're keeping an eye on"}
        </p>
      </div>

      {listings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
          <Heart className="size-10 text-muted-foreground" aria-hidden />
          <p className="font-medium">Nothing saved yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Tap the heart on any auction to save it here and keep track of the
            bidding.
          </p>
          <Button asChild size="sm" className="mt-1">
            <Link href="/listings">Browse auctions</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {pagination.hasPrev ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={pageHref(pagination.page - 1)}>Previous</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          <span className="px-2 text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          {pagination.hasNext ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={pageHref(pagination.page + 1)}>Next</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
