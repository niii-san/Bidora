import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { fetchReportsAction } from "@/lib/actions/reports";
import { formatDateTime } from "@/lib/format";
import {
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  ReportStatus,
} from "@/lib/types";
import { ReportActions } from "@/components/admin/report-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reports" };

const FILTERS: { value: ReportStatus | "all"; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "reviewing", label: "Reviewing" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
  { value: "all", label: "All" },
];

const STATUS_VARIANT: Record<
  ReportStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  open: "default",
  reviewing: "default",
  resolved: "secondary",
  dismissed: "outline",
};

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.role !== "admin" && user?.role !== "moderator") redirect("/admin");

  const status = (
    FILTERS.some((f) => f.value === query.status) ? query.status : "open"
  ) as ReportStatus | "all";

  const { reports } = await fetchReportsAction(status);

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Reports</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Member reports against listings and users.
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
            <Link href={`/admin/reports?status=${filter.value}`}>
              {filter.label}
            </Link>
          </Button>
        ))}
      </nav>

      {reports.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          No reports here.
        </div>
      ) : (
        <ul className="grid gap-3">
          {reports.map((report) => {
            const targetHref =
              report.targetType === "listing"
                ? `/listings/${report.targetId}`
                : `/users/${report.targetId}`;
            const open =
              report.status === "open" || report.status === "reviewing";
            return (
              <li key={report.id}>
                <Card>
                  <CardContent className="grid gap-3 py-4 sm:grid-cols-[1fr_auto]">
                    <div className="grid gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={STATUS_VARIANT[report.status]}
                          className={cn(
                            report.status === "reviewing" && "opacity-80",
                          )}
                        >
                          {REPORT_STATUS_LABELS[report.status]}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {report.targetType}
                        </Badge>
                        <span className="text-sm font-medium">
                          {REPORT_REASON_LABELS[report.reason]}
                        </span>
                      </div>
                      <p className="text-sm">
                        <span className="text-muted-foreground">Target: </span>
                        <Link
                          href={targetHref}
                          className="font-medium text-primary hover:underline"
                        >
                          {report.targetLabel}
                        </Link>
                      </p>
                      {report.details && (
                        <p className="text-sm text-muted-foreground">
                          “{report.details}”
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        By{" "}
                        <Link
                          href={`/users/${report.reporter.id}`}
                          className="hover:underline"
                        >
                          {report.reporter.fullName}
                        </Link>{" "}
                        · {formatDateTime(report.createdAt)}
                      </p>
                      {report.resolutionNote && (
                        <p className="text-xs text-muted-foreground">
                          Note: {report.resolutionNote}
                        </p>
                      )}
                    </div>

                    {open && (
                      <div className="sm:w-56">
                        <ReportActions reportId={report.id} />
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
