"use client";

import { useActionState } from "react";
import { Gavel, Loader2, TrendingUp, TriangleAlert } from "lucide-react";
import { placeBidAction } from "@/lib/actions/bids";
import { initialFormState } from "@/lib/form-state";
import { BidContext, formatPrice } from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";

/** Max-bid form (eBay proxy model): the system bids the minimum needed
 * and auto-raises on the bidder's behalf up to their private max. */
export function BidPanel({
  listingId,
  context,
}: {
  listingId: string;
  context: BidContext;
}) {
  const [state, formAction, isPending] = useActionState(
    placeBidAction.bind(null, listingId),
    initialFormState
  );

  return (
    <div className="grid gap-3">
      {context.isLeading ? (
        <Alert className="border-primary/30 text-primary">
          <TrendingUp aria-hidden />
          <AlertTitle>You are the highest bidder</AlertTitle>
          <AlertDescription>
            Your maximum: {formatPrice(context.myMaxAmount)} — kept private,
            we bid for you only as needed.
          </AlertDescription>
        </Alert>
      ) : context.myMaxAmount !== null ? (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>You have been outbid</AlertTitle>
          <AlertDescription>
            Another bidder holds a higher maximum than your{" "}
            {formatPrice(context.myMaxAmount)}. Raise it to get back in
            front.
          </AlertDescription>
        </Alert>
      ) : null}

      {state.formError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>{state.formError}</AlertTitle>
        </Alert>
      )}

      <form action={formAction} className="grid gap-2">
        <Label htmlFor="maxAmount">Your maximum bid (Rs)</Label>
        <div className="flex gap-2">
          <Input
            id="maxAmount"
            name="maxAmount"
            type="number"
            inputMode="numeric"
            min={context.minNextBid ?? 1}
            step={1}
            placeholder={
              context.minNextBid !== null
                ? `${context.minNextBid} or more`
                : ""
            }
            defaultValue={state.values.maxAmount}
            required
            className="h-11"
            aria-invalid={!!state.fieldErrors.maxAmount}
            aria-describedby="maxAmount-error"
          />
          <Button size="lg" type="submit" disabled={isPending} className="h-11">
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Gavel className="size-4" aria-hidden />
            )}
            Place bid
          </Button>
        </div>
        <FieldError id="maxAmount-error" message={state.fieldErrors.maxAmount} />
        <p className="text-xs text-muted-foreground">
          Bid {formatPrice(context.minNextBid)} or more. Your maximum stays
          private — we bid the minimum needed and raise automatically for
          you up to it.
        </p>
      </form>
    </div>
  );
}
