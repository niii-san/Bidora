import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ImageOff, PackageOpen, Pencil } from "lucide-react";
import { apiFetch, ApiPagination } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  LISTING_STATUS_LABELS,
  Listing,
  ListingStatus,
  formatPrice,
} from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { timeLeft, formatDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My listings" };

const TABS: { value: string; label: string }[] = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "pending_review", label: "In review" },
  { value: "rejected", label: "Rejected" },
  { value: "scheduled", label: "Scheduled" },
  { value: "active", label: "Live" },
  { value: "ended", label: "Ended" },
];

const STATUS_BADGE_VARIANT: Partial<
  Record<ListingStatus, "default" | "secondary" | "destructive" | "outline">
> = {
  active: "default",
  rejected: "destructive",
};

export default async function MyListingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const raw = await searchParams;
  const status = typeof raw.status === "string" ? raw.status : "";
  const page = typeof raw.page === "string" ? raw.page : "1";

  const search = new URLSearchParams();
  if (status) search.set("status", status);
  if (page !== "1") search.set("page", page);
  const res = await apiFetch<{ listings: Listing[] }>(
    `/listings/me${search.size > 0 ? `?${search}` : ""}`
  );
  const listings = res.ok ? (res.data?.listings ?? []) : [];
  const pagination: ApiPagination | null = res.pagination ?? null;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            My listings
          </h1>
          <p className="mt-1 text-muted-foreground">
            Everything you&apos;ve listed on Bidora.
          </p>
        </div>
        <Button asChild>
          <Link href="/sell">Sell an item</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-1 border-b">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tab.value ? `/my-listings?status=${tab.value}` : "/my-listings"}
            className={cn(
              "border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              status === tab.value
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {listings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
          <PackageOpen className="size-10 text-muted-foreground" aria-hidden />
          <p className="font-medium">Nothing here yet</p>
          <p className="text-sm text-muted-foreground">
            {status
              ? "No listings with this status."
              : "List your first item to get started."}
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {listings.map((listing) => {
            const cover = listing.images[0];
            const coverSrc = cover ? mediaUrl(cover.thumbnailUrl) : null;
            return (
              <div
                key={listing.id}
                className="flex items-center gap-4 rounded-xl border bg-card p-3"
              >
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
                      href={`/sell/${listing.id}/edit`}
                      className="truncate text-sm font-medium hover:underline"
                    >
                      {listing.title}
                    </Link>
                    <Badge
                      variant={
                        STATUS_BADGE_VARIANT[listing.status] ?? "secondary"
                      }
                    >
                      {LISTING_STATUS_LABELS[listing.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(listing.currentPrice ?? listing.startingPrice)}{" "}
                    · {listing.bidCount} bid
                    {listing.bidCount === 1 ? "" : "s"}
                    {listing.status === "active" &&
                      ` · ${timeLeft(listing.endsAt)} left`}
                    {listing.status === "scheduled" &&
                      listing.scheduledStartAt &&
                      ` · starts ${formatDateTime(listing.scheduledStartAt)}`}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  {listing.status === "active" && (
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/listings/${listing.id}`}>View</Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/sell/${listing.id}/edit`}>
                      <Pencil className="size-3.5" aria-hidden />
                      Manage
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-sm">
          <span className="text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </span>
        </div>
      )}
    </div>
  );
}
