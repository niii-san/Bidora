import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchBidFlagsAction } from "@/lib/actions/bid-flags";
import { formatDateTime } from "@/lib/format";
import { BidFlagReview } from "@/components/admin/bid-flag-review";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Shill flags" };

const FILTERS = [
  { value: "open", label: "Open" },
  { value: "reviewed", label: "Reviewed" },
  { value: "all", label: "All" },
] as const;

export default async function AdminBidFlagsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.role !== "admin" && user?.role !== "moderator") redirect("/admin");

  const status = (
    FILTERS.some((f) => f.value === query.status) ? query.status : "open"
  ) as "open" | "reviewed" | "all";

  const { flags } = await fetchBidFlagsAction(status);

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <ShieldAlert className="size-5 text-primary" aria-hidden />
          Shill bid flags
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Bids placed from the same network as the seller. Shared campus/office
          IPs are common — review, don&apos;t assume guilt.
        </p>
      </div>

      <nav className="flex flex-wrap gap-1">
        {FILTERS.map((filter) => (
          <Button
            key={filter.value}
            asChild
            variant={status === filter.value ? "default" : "outline"}
            size="sm"
          >
            <Link href={`/admin/bid-flags?status=${filter.value}`}>
              {filter.label}
            </Link>
          </Button>
        ))}
      </nav>

      {flags.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          No flags here.
        </div>
      ) : (
        <ul className="grid gap-3">
          {flags.map((flag) => (
            <li key={flag.id}>
              <Card>
                <CardContent className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="grid gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          flag.status === "open" ? "default" : "secondary"
                        }
                      >
                        {flag.status === "open" ? "Open" : "Reviewed"}
                      </Badge>
                      <Badge variant="outline">Shared IP</Badge>
                    </div>
                    <p className="text-sm">
                      <Link
                        href={`/listings/${flag.listing.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {flag.listing.title}
                      </Link>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Bidder{" "}
                      <Link
                        href={`/users/${flag.bidder.id}`}
                        className="hover:underline"
                      >
                        {flag.bidder.fullName}
                      </Link>{" "}
                      shares an IP with seller{" "}
                      <Link
                        href={`/users/${flag.seller.id}`}
                        className="hover:underline"
                      >
                        {flag.seller.fullName}
                      </Link>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(flag.createdAt)}
                    </p>
                  </div>
                  {flag.status === "open" && (
                    <BidFlagReview flagId={flag.id} />
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
