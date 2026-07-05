import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Info, Lock, PiggyBank, Wallet as WalletIcon } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getWallet } from "@/lib/wallet";
import { formatDateTime } from "@/lib/format";
import { WALLET_TRANSACTION_LABELS, formatPrice } from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export const metadata: Metadata = { title: "Wallet" };

const CREDIT_TYPES = ["admin_credit", "escrow_release", "escrow_refund"];

export default async function WalletPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams]);
  if (!user) redirect("/login");

  const page = Math.max(1, parseInt(query.page ?? "") || 1);
  const { wallet, transactions, pagination } = await getWallet(page);

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Wallet</h1>
        <p className="mt-1 text-muted-foreground">
          Bids are backed by your balance — the maximum of an auction
          you&apos;re leading stays locked until you&apos;re outbid or the
          auction ends.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <PiggyBank className="size-4" aria-hidden />
              Available to bid
            </CardDescription>
            <CardTitle className="text-2xl text-primary">
              {formatPrice(wallet?.available ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <Lock className="size-4" aria-hidden />
              Locked in bids
            </CardDescription>
            <CardTitle className="text-2xl">
              {formatPrice(wallet?.held ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5">
              <WalletIcon className="size-4" aria-hidden />
              Total balance
            </CardDescription>
            <CardTitle className="text-2xl">
              {formatPrice(wallet?.balance ?? 0)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Load funds</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <Button size="lg" disabled className="w-fit">
            Load with eSewa — coming soon
          </Button>
          <Alert>
            <Info aria-hidden />
            <AlertTitle>eSewa top-ups aren&apos;t live yet</AlertTitle>
            <AlertDescription>
              Until then (or if a top-up ever fails to arrive), contact the
              Bidora team and an admin will credit your wallet manually.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Transactions{pagination ? ` (${pagination.total})` : ""}
          </CardTitle>
          <CardDescription>
            Every balance change — bid locks aren&apos;t transactions and
            don&apos;t appear here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No transactions yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Balance after</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => {
                  const isCredit = CREDIT_TYPES.includes(tx.type);
                  return (
                    <TableRow key={tx.id}>
                      <TableCell>
                        <div className="grid gap-0.5">
                          <Badge
                            variant={isCredit ? "default" : "secondary"}
                            className="w-fit"
                          >
                            {WALLET_TRANSACTION_LABELS[tx.type]}
                          </Badge>
                          {tx.note && (
                            <span className="max-w-72 truncate text-xs text-muted-foreground">
                              {tx.note}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell
                        className={`text-right font-medium tabular-nums ${isCredit ? "text-primary" : ""}`}
                      >
                        {isCredit ? "+" : "−"}
                        {formatPrice(tx.amount)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatPrice(tx.balanceAfter)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(tx.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              {pagination.hasPrev ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/wallet?page=${pagination.page - 1}`}>
                    Newer
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  Newer
                </Button>
              )}
              <span className="text-xs text-muted-foreground">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              {pagination.hasNext ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/wallet?page=${pagination.page + 1}`}>
                    Older
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  Older
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
