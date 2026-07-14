import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ScrollText } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchAuditLogsAction } from "@/lib/actions/audit";
import { formatDateTime } from "@/lib/format";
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

export const metadata: Metadata = { title: "Audit log" };

const FILTERS = [
  { value: "all", label: "All" },
  { value: "wallet", label: "Wallet" },
  { value: "escrow", label: "Escrow" },
  { value: "bid", label: "Bids" },
  { value: "report", label: "Reports" },
  { value: "dispute", label: "Disputes" },
] as const;

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; page?: string }>;
}) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.role !== "admin") redirect("/admin");

  const action = FILTERS.some((f) => f.value === query.action)
    ? query.action!
    : "all";
  const page = query.page ? Number(query.page) || 1 : 1;
  const { logs, pagination } = await fetchAuditLogsAction(action, page);

  const pageHref = (target: number) =>
    `/admin/audit?action=${action}&page=${target}`;

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <ScrollText className="size-5 text-primary" aria-hidden />
          Audit log
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Append-only trail of staff actions and money-relevant state changes.
        </p>
      </div>

      <nav className="flex flex-wrap gap-1">
        {FILTERS.map((filter) => (
          <Button
            key={filter.value}
            asChild
            variant={action === filter.value ? "default" : "outline"}
            size="sm"
          >
            <Link href={`/admin/audit?action=${filter.value}`}>
              {filter.label}
            </Link>
          </Button>
        ))}
      </nav>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">
          No audit entries.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatDateTime(log.createdAt)}
                  </TableCell>
                  <TableCell className="text-sm">
                    <Link
                      href={`/users/${log.actor.id}`}
                      className="hover:underline"
                    >
                      {log.actor.fullName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-xs">
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {log.targetType}:{log.targetId.slice(0, 8)}…
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <code className="block truncate text-xs text-muted-foreground">
                      {log.details ? JSON.stringify(log.details) : "—"}
                    </code>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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
