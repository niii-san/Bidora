import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Scale } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchDisputesAction } from "@/lib/actions/disputes";
import { formatDateTime } from "@/lib/format";
import {
  DISPUTE_REASON_LABELS,
  DISPUTE_STATUS_LABELS,
  DisputeStatus,
} from "@/lib/types";
import { DisputeActions } from "@/components/admin/dispute-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = { title: "Disputes" };

const FILTERS: { value: DisputeStatus | "all"; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "under_review", label: "Under review" },
  { value: "resolved", label: "Resolved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const STATUS_VARIANT: Record<
  DisputeStatus,
  "default" | "secondary" | "outline"
> = {
  open: "default",
  under_review: "default",
  resolved: "secondary",
  rejected: "outline",
};

export default async function AdminDisputesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.role !== "admin" && user?.role !== "moderator") redirect("/admin");

  const status = (
    FILTERS.some((f) => f.value === query.status) ? query.status : "open"
  ) as DisputeStatus | "all";

  const { disputes } = await fetchDisputesAction(status);

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Scale className="size-5 text-primary" aria-hidden />
          Disputes
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Mediate disagreements between buyers and sellers.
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
            <Link href={`/admin/disputes?status=${filter.value}`}>
              {filter.label}
            </Link>
          </Button>
        ))}
      </nav>

      {disputes.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          No disputes here.
        </div>
      ) : (
        <ul className="grid gap-3">
          {disputes.map((dispute) => {
            const openState =
              dispute.status === "open" ||
              dispute.status === "under_review";
            return (
              <li key={dispute.id}>
                <Card>
                  <CardContent className="grid gap-3 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={STATUS_VARIANT[dispute.status]}>
                        {DISPUTE_STATUS_LABELS[dispute.status]}
                      </Badge>
                      <span className="text-sm font-medium">
                        {DISPUTE_REASON_LABELS[dispute.reason]}
                      </span>
                    </div>
                    <p className="text-sm">
                      <span className="text-muted-foreground">Order: </span>
                      <Link
                        href={`/orders/${dispute.orderId}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {dispute.listing.title}
                      </Link>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      “{dispute.details}”
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Opened by{" "}
                      <Link
                        href={`/users/${dispute.openedBy.id}`}
                        className="hover:underline"
                      >
                        {dispute.openedBy.fullName}
                      </Link>{" "}
                      · {formatDateTime(dispute.createdAt)}
                    </p>
                    {dispute.resolutionNote && (
                      <p className="text-xs text-muted-foreground">
                        Note: {dispute.resolutionNote}
                      </p>
                    )}

                    {openState && (
                      <div className="border-t pt-3">
                        <DisputeActions
                          disputeId={dispute.id}
                          canReview={dispute.status === "open"}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
