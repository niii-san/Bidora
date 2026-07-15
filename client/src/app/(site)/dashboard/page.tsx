import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Eye, Gavel, Heart, Percent, Tag, Trophy, Wallet } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchSellerAnalyticsAction } from "@/lib/actions/analytics";
import { LISTING_STATUS_LABELS, formatPrice } from "@/lib/types";
import { StatCard } from "@/components/analytics/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const firstName = user.fullName.split(/\s+/)[0];
  const analytics = await fetchSellerAnalyticsAction();
  const totals = analytics?.totals;
  const listings = analytics?.listings ?? [];

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Your selling performance at a glance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Eye} label="Total views" value={totals?.views ?? 0} />
        <StatCard icon={Gavel} label="Bids received" value={totals?.bids ?? 0} />
        <StatCard
          icon={Heart}
          label="Watchers"
          value={totals?.watches ?? 0}
        />
        <StatCard
          icon={Percent}
          label="Bid conversion"
          value={`${totals?.conversionPercent ?? 0}%`}
          hint="bids ÷ views"
        />
        <StatCard icon={Tag} label="Listings" value={totals?.listings ?? 0} />
        <StatCard icon={Trophy} label="Sold" value={totals?.sold ?? 0} />
        <StatCard
          icon={Wallet}
          label="Gross sales"
          value={formatPrice(totals?.gmv ?? 0)}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-base">Listing performance</CardTitle>
          <Button asChild variant="outline" size="sm">
            <Link href="/my-listings">Manage listings</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {listings.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
              You haven&apos;t listed anything yet.{" "}
              <Link href="/sell" className="text-primary hover:underline">
                Create your first listing
              </Link>
              .
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Listing</TableHead>
                    <TableHead className="text-right">Views</TableHead>
                    <TableHead className="text-right">Bids</TableHead>
                    <TableHead className="text-right">Watchers</TableHead>
                    <TableHead className="text-right">Conv.</TableHead>
                    <TableHead className="text-right">Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {listings.map((l) => (
                    <TableRow key={l.listingId}>
                      <TableCell>
                        <Link
                          href={`/listings/${l.listingId}`}
                          className="font-medium hover:underline"
                        >
                          {l.title}
                        </Link>
                        <div className="mt-0.5">
                          <Badge variant="outline" className="text-[10px]">
                            {LISTING_STATUS_LABELS[l.status]}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {l.views}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {l.bids}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {l.watches}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {l.conversionPercent}%
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {l.sold ? formatPrice(l.finalPrice) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
