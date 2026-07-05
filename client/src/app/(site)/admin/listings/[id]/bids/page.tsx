import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { Listing, StaffBid, formatPrice } from "@/lib/types";
import { BidRetractDialog } from "@/components/admin/bid-retract-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Bid history (staff)" };

export default async function AdminListingBidsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const [listingRes, bidsRes] = await Promise.all([
    apiFetch<{ listing: Listing }>(`/listings/${id}`),
    apiFetch<{ bids: StaffBid[] }>(`/admin/listings/${id}/bids`),
  ]);
  if (!listingRes.ok || !bidsRes.ok) notFound();
  const listing = listingRes.data!.listing;
  const bids = bidsRes.data!.bids;
  const canRetract = user?.role === "admin" && listing.status === "active";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Bids on{" "}
          <Link
            href={`/listings/${listing.id}`}
            className="text-primary underline-offset-4 hover:underline"
          >
            {listing.title}
          </Link>
        </CardTitle>
        <CardDescription>
          Unmasked view with private maximums — staff only. Current price{" "}
          {formatPrice(listing.currentPrice)} · {listing.bidCount} standing
          bid{listing.bidCount === 1 ? "" : "s"} · status {listing.status}.
          {canRetract
            ? " Retracting a bid replays the auction as if it never happened and is recorded in the audit trail."
            : user?.role === "admin"
              ? " Bids can only be retracted while the auction is running."
              : " Only admins can retract bids."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {bids.length === 0 ? (
          <p className="text-sm text-muted-foreground">No bids.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bidder</TableHead>
                <TableHead>Shown amount</TableHead>
                <TableHead>Private max</TableHead>
                <TableHead>Placed</TableHead>
                <TableHead>Status</TableHead>
                {canRetract && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {bids.map((bid) => (
                <TableRow
                  key={bid.id}
                  className={
                    bid.status === "retracted"
                      ? "text-muted-foreground line-through"
                      : undefined
                  }
                >
                  <TableCell>
                    <div className="grid">
                      <span className="font-medium">
                        {bid.bidder.fullName}
                        {bid.isAuto && (
                          <Badge
                            variant="secondary"
                            className="ml-2 text-[10px] no-underline"
                          >
                            auto
                          </Badge>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {bid.bidder.emailAddress}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatPrice(bid.amount)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {bid.maxAmount !== null
                      ? formatPrice(bid.maxAmount)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatDateTime(bid.createdAt)}
                  </TableCell>
                  <TableCell>
                    {bid.status === "retracted" ? (
                      <span
                        className="text-xs"
                        title={bid.retractionReason ?? undefined}
                      >
                        Retracted
                        {bid.retractionReason
                          ? ` — ${bid.retractionReason}`
                          : ""}
                      </span>
                    ) : (
                      <Badge variant="secondary">Standing</Badge>
                    )}
                  </TableCell>
                  {canRetract && (
                    <TableCell className="text-right">
                      {bid.status === "active" && !bid.isAuto && (
                        <BidRetractDialog
                          listingId={listing.id}
                          bidId={bid.id}
                        />
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
