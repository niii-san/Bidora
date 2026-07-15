import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { AdminUser, formatPrice } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { UserActions } from "@/components/admin/user-actions";
import { BalanceAdjustDialog } from "@/components/admin/balance-adjust-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") redirect("/admin");

  const raw = await searchParams;
  const search = typeof raw.search === "string" ? raw.search : "";

  const query = new URLSearchParams({ limit: "50" });
  if (search) query.set("search", search);
  const res = await apiFetch<{ users: AdminUser[] }>(
    `/admin/users?${query}`
  );
  const users = res.ok ? (res.data?.users ?? []) : [];
  const total = res.pagination?.total ?? users.length;

  return (
    <div className="grid gap-4">
      <form method="GET" action="/admin/users" className="flex max-w-md gap-2">
        <div className="relative flex-1">
          <Search
            className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            name="search"
            placeholder="Search by name or email…"
            defaultValue={search}
            className="h-9 pl-8"
          />
        </div>
        <Button type="submit" size="sm" className="h-9">
          Search
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        {total} account{total === 1 ? "" : "s"}
        {search && ` matching "${search}"`}
      </p>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((account) => (
              <TableRow key={account.id}>
                <TableCell>
                  <div className="grid gap-0.5">
                    <span className="font-medium">{account.fullName}</span>
                    <span className="text-xs text-muted-foreground">
                      {account.emailAddress}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      account.role === "admin" ? "default" : "secondary"
                    }
                  >
                    {account.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  {account.status === "suspended" ? (
                    <div className="grid gap-0.5">
                      <Badge variant="destructive">Suspended</Badge>
                      {account.suspensionReason && (
                        <span className="max-w-52 truncate text-xs text-muted-foreground">
                          {account.suspensionReason}
                        </span>
                      )}
                    </div>
                  ) : (
                    <Badge variant="outline">Active</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatPrice(account.balance)}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {formatDateTime(account.createdAt)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <BalanceAdjustDialog
                      userId={account.id}
                      userName={account.fullName}
                    />
                    <UserActions
                      userId={account.id}
                      status={account.status}
                      role={account.role}
                      isSelf={account.id === user?.id}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
