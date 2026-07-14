"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Truck } from "lucide-react";
import { deliverOrderAction, shipOrderAction } from "@/lib/actions/orders";
import { Order } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/confirm-dialog";

/**
 * The action available to the current viewer on an order: the seller ships
 * a not-yet-shipped order; the buyer confirms delivery once shipped.
 */
export function OrderActions({ order }: { order: Order }) {
  const [tracking, setTracking] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const ship = () =>
    startTransition(async () => {
      setError(await shipOrderAction(order.id, tracking.trim()));
    });

  const deliver = () =>
    startTransition(async () => {
      setError(await deliverOrderAction(order.id));
    });

  if (order.status === "cancelled") return null;

  if (order.role === "seller" && order.shippingStatus === "not_shipped") {
    return (
      <div className="grid gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="tracking">Tracking / carrier (optional)</Label>
          <Input
            id="tracking"
            placeholder="e.g. Aramex 1234567890"
            value={tracking}
            maxLength={300}
            onChange={(event) => setTracking(event.target.value)}
          />
        </div>
        <Button onClick={ship} disabled={isPending} className="w-fit">
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Truck className="size-4" aria-hidden />
          )}
          Mark as shipped
        </Button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  if (order.role === "buyer" && order.shippingStatus === "shipped") {
    return (
      <div className="grid gap-2">
        <ConfirmDialog
          title="Confirm you received this item?"
          description="Only confirm once the item has arrived. This lets the admin release the payment to the seller."
          confirmLabel="Confirm delivery"
          onConfirm={deliver}
          trigger={
            <Button disabled={isPending} className="w-fit">
              {isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <CheckCircle2 className="size-4" aria-hidden />
              )}
              Confirm delivery
            </Button>
          }
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  return null;
}
