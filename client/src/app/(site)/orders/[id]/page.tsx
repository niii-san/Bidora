import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ImageOff } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { fetchOrderAction } from "@/lib/actions/orders";
import { fetchOrderMessagesAction } from "@/lib/actions/messaging";
import { fetchOrderReviewsAction } from "@/lib/actions/reviews";
import { fetchOrderDisputeAction } from "@/lib/actions/disputes";
import { mediaUrl } from "@/lib/media";
import { formatDateTime } from "@/lib/format";
import { formatPrice } from "@/lib/types";
import { OrderStatusBadges } from "@/components/orders/order-status-badges";
import { OrderActions } from "@/components/orders/order-actions";
import { OrderThread } from "@/components/messaging/order-thread";
import { OrderReviewSection } from "@/components/reviews/order-review-section";
import { OrderDisputeSection } from "@/components/disputes/order-dispute-section";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = { title: "Order" };

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const order = await fetchOrderAction(id);
  if (!order) notFound();

  const [messages, reviewData, dispute] = await Promise.all([
    fetchOrderMessagesAction(id),
    fetchOrderReviewsAction(id),
    fetchOrderDisputeAction(id),
  ]);

  const img = mediaUrl(order.listing.imageUrl);
  const counterparty = order.role === "buyer" ? order.seller : order.buyer;

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 mb-2 text-muted-foreground"
        >
          <Link href="/orders">
            <ArrowLeft className="size-4" aria-hidden />
            All orders
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Order</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Placed {formatDateTime(order.createdAt)}
        </p>
      </div>

      <Card>
        <CardContent className="flex gap-4 pt-6">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt="" className="size-full object-cover" />
            ) : (
              <ImageOff className="size-7 text-muted-foreground" aria-hidden />
            )}
          </div>
          <div className="grid flex-1 gap-2">
            <Link
              href={`/listings/${order.listing.id}`}
              className="font-medium leading-snug hover:underline"
            >
              {order.listing.title}
            </Link>
            <span className="text-lg font-semibold">
              {formatPrice(order.finalPrice)}
            </span>
            <OrderStatusBadges order={order} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <Row
            label={order.role === "buyer" ? "Seller" : "Buyer"}
            value={
              <Link
                href={`/users/${counterparty.id}`}
                className="font-medium text-primary hover:underline"
              >
                {counterparty.fullName}
              </Link>
            }
          />
          <Separator />
          <Row
            label="Your role"
            value={<span className="font-medium capitalize">{order.role}</span>}
          />
          {order.trackingInfo && (
            <>
              <Separator />
              <Row
                label="Tracking"
                value={
                  <span className="font-medium">{order.trackingInfo}</span>
                }
              />
            </>
          )}
          {order.shippedAt && (
            <>
              <Separator />
              <Row
                label="Shipped"
                value={
                  <span className="font-medium">
                    {formatDateTime(order.shippedAt)}
                  </span>
                }
              />
            </>
          )}
          {order.deliveredAt && (
            <>
              <Separator />
              <Row
                label="Delivered"
                value={
                  <span className="font-medium">
                    {formatDateTime(order.deliveredAt)}
                  </span>
                }
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {order.role === "seller" ? "Fulfilment" : "Delivery"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ActionArea order={order} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Messages with {counterparty.fullName}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <OrderThread orderId={order.id} initialMessages={messages} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderReviewSection
            orderId={order.id}
            canReview={order.canReview}
            counterpartyName={counterparty.fullName}
            initialReviews={reviewData.reviews}
            initialMine={reviewData.mine}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dispute</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderDisputeSection
            orderId={order.id}
            initialDispute={dispute}
            canOpen={order.status !== "cancelled"}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      {value}
    </div>
  );
}

function ActionArea({
  order,
}: {
  order: Awaited<ReturnType<typeof fetchOrderAction>>;
}) {
  if (!order) return null;

  const seller = order.role === "seller";
  const hint =
    order.status === "cancelled"
      ? "This order was cancelled and refunded."
      : order.status === "completed"
        ? "This order is complete — payment has been settled."
        : seller
          ? order.shippingStatus === "not_shipped"
            ? "Ship the item, then mark it shipped so the buyer can track it."
            : order.shippingStatus === "shipped"
              ? "Waiting for the buyer to confirm delivery."
              : "Delivery confirmed. Payment settles once the admin releases escrow."
          : order.shippingStatus === "not_shipped"
            ? "Waiting for the seller to ship your item."
            : order.shippingStatus === "shipped"
              ? "Your item is on the way — confirm once it arrives."
              : "You confirmed delivery. Payment settles once the admin releases escrow.";

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">{hint}</p>
      <OrderActions order={order} />
    </div>
  );
}
