import {
  ORDER_PAYMENT_LABELS,
  ORDER_SHIPPING_LABELS,
  ORDER_STATUS_LABELS,
  Order,
} from "@/lib/types";
import { Badge } from "@/components/ui/badge";

type BadgeVariant = "default" | "secondary" | "outline" | "destructive";

const STATUS_VARIANT: Record<Order["status"], BadgeVariant> = {
  active: "default",
  completed: "secondary",
  cancelled: "destructive",
};

const PAYMENT_VARIANT: Record<Order["paymentStatus"], BadgeVariant> = {
  pending: "outline",
  paid: "default",
  failed: "destructive",
  refunded: "destructive",
};

const SHIPPING_VARIANT: Record<Order["shippingStatus"], BadgeVariant> = {
  not_shipped: "outline",
  shipped: "default",
  delivered: "secondary",
};

/** The three order state badges — status, payment, shipping. */
export function OrderStatusBadges({ order }: { order: Order }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant={STATUS_VARIANT[order.status]}>
        {ORDER_STATUS_LABELS[order.status]}
      </Badge>
      <Badge variant={PAYMENT_VARIANT[order.paymentStatus]}>
        {ORDER_PAYMENT_LABELS[order.paymentStatus]}
      </Badge>
      <Badge variant={SHIPPING_VARIANT[order.shippingStatus]}>
        {ORDER_SHIPPING_LABELS[order.shippingStatus]}
      </Badge>
    </div>
  );
}
