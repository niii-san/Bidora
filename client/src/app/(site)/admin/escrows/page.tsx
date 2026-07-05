import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { Escrow, EscrowStatus, formatPrice } from "@/lib/types";
import { EscrowActions } from "@/components/admin/escrow-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Escrows" };

const STATUS_BADGES: Record<
  EscrowStatus,
  "default" | "secondary" | "outline"
> = { held: "default", released: "secondary", refunded: "outline" };

export default async function AdminEscrowsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.role !== "admin") redirect("/admin");

  const status = ["held", "released", "refunded"].includes(
    query.status ?? ""
  )
    ? (query.status as EscrowStatus)
    : "held";

  const res = await apiFetch<{ escrows: Escrow[] }>(
    `/admin/escrows?status=${status}&limit=50`
  );
  const escrows = res.ok ? (res.data?.escrows ?? []) : [];

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Winners&apos; payments held by the platform. Release to the seller
        once the item is delivered, or refund the buyer if the sale falls
        through — both are audited.
      </p>

      <div className="flex gap-1">
        {(["held", "released", "refunded"] as const).map((tab) => (
          <Button
            key={tab}
            size="sm"
            variant={tab === status ? "default" : "ghost"}
            asChild
          >
            <Link href={`/admin/escrows?status=${tab}`}>
              {tab[0].toUpperCase() + tab.slice(1)}
            </Link>
          </Button>
        ))}
      </div>

      {escrows.length === 0 ? (
        <p className="rounded-xl border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          No {status} escrows.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Listing</TableHead>
                <TableHead>Buyer</TableHead>
                <TableHead>Seller</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>{status === "held" ? "Decision" : "Resolved"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {escrows.map((escrow) => (
                <TableRow key={escrow.id}>
                  <TableCell>
                    <Link
                      href={`/listings/${escrow.listing.id}`}
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {escrow.listing.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      sold {formatDateTime(escrow.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="grid gap-0.5 text-sm">
                      {escrow.buyer.fullName}
                      <span className="text-xs text-muted-foreground">
                        {escrow.buyer.emailAddress}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="grid gap-0.5 text-sm">
                      {escrow.seller.fullName}
                      <span className="text-xs text-muted-foreground">
                        {escrow.seller.emailAddress}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatPrice(escrow.amount)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_BADGES[escrow.status]}>
                      {escrow.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {escrow.status === "held" ? (
                      <EscrowActions
                        escrowId={escrow.id}
                        amountLabel={formatPrice(escrow.amount)}
                        sellerName={escrow.seller.fullName}
                        buyerName={escrow.buyer.fullName}
                      />
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(escrow.resolvedAt)}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
