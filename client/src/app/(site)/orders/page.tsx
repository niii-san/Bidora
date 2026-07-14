import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ImageOff, Package } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchOrdersAction } from "@/lib/actions/orders";
import { mediaUrl } from "@/lib/media";
import { formatDateTime } from "@/lib/format";
import { formatPrice } from "@/lib/types";
import { OrderStatusBadges } from "@/components/orders/order-status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const raw = await searchParams;
  const page = typeof raw.page === "string" ? Number(raw.page) || 1 : 1;
  const { orders, pagination } = await fetchOrdersAction(page);

  function pageHref(target: number): string {
    return target > 1 ? `/orders?page=${target}` : "/orders";
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Package className="size-6 text-primary" aria-hidden />
          Orders
        </h1>
        <p className="mt-1 text-muted-foreground">
          Auctions you&apos;ve won or sold.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
          <Package className="size-10 text-muted-foreground" aria-hidden />
          <p className="font-medium">No orders yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            When you win an auction or sell an item, the transaction shows up
            here.
          </p>
          <Button asChild size="sm" className="mt-1">
            <Link href="/listings">Browse auctions</Link>
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3">
          {orders.map((order) => {
            const img = mediaUrl(order.listing.imageUrl);
            return (
              <li key={order.id}>
                <Link
                  href={`/orders/${order.id}`}
                  className="flex gap-4 rounded-xl border bg-card p-3 transition-colors hover:bg-accent"
                >
                  <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <ImageOff
                        className="size-6 text-muted-foreground"
                        aria-hidden
                      />
                    )}
                  </div>
                  <div className="grid flex-1 gap-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-medium leading-snug">
                        {order.listing.title}
                      </span>
                      <Badge variant="outline" className="shrink-0 capitalize">
                        {order.role}
                      </Badge>
                    </div>
                    <span className="text-sm font-semibold">
                      {formatPrice(order.finalPrice)}
                    </span>
                    <OrderStatusBadges order={order} />
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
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
