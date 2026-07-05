import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { getCategoryTree, getListings, BrowseParams } from "@/lib/listings";
import { ListingCard } from "@/components/listings/listing-card";
import { BrowseFilters } from "@/components/listings/browse-filters";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Browse auctions" };

function pageHref(params: BrowseParams, page: number): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && key !== "page") search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return `/listings${query ? `?${query}` : ""}`;
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params: BrowseParams = {
    q: typeof raw.q === "string" ? raw.q : undefined,
    category: typeof raw.category === "string" ? raw.category : undefined,
    condition: typeof raw.condition === "string" ? raw.condition : undefined,
    status: typeof raw.status === "string" ? raw.status : undefined,
    location: typeof raw.location === "string" ? raw.location : undefined,
    sort: typeof raw.sort === "string" ? raw.sort : undefined,
    minPrice: typeof raw.minPrice === "string" ? raw.minPrice : undefined,
    maxPrice: typeof raw.maxPrice === "string" ? raw.maxPrice : undefined,
    page: typeof raw.page === "string" ? raw.page : undefined,
  };

  const [{ listings, pagination }, categories] = await Promise.all([
    getListings(params),
    getCategoryTree(),
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Browse auctions
        </h1>
        <p className="mt-1 text-muted-foreground">
          {pagination
            ? `${pagination.total} listing${pagination.total === 1 ? "" : "s"} found`
            : "Browse listings"}
        </p>
      </div>

      <BrowseFilters categories={categories} params={params} />

      {listings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
          <PackageSearch
            className="size-10 text-muted-foreground"
            aria-hidden
          />
          <p className="font-medium">No listings match your filters</p>
          <p className="text-sm text-muted-foreground">
            Try widening the search, or check back soon.
          </p>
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
              <Link href={pageHref(params, pagination.page - 1)}>
                Previous
              </Link>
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
              <Link href={pageHref(params, pagination.page + 1)}>Next</Link>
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
