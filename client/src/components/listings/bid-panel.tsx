"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  Gavel,
  Loader2,
  PiggyBank,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { placeBidAction } from "@/lib/actions/bids";
import { initialFormState } from "@/lib/form-state";
import { BidContext, formatPrice } from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";

/**
 * Max-bid panel (eBay proxy model). A bidder has ONE bid per auction —
 * their private maximum; submitting again raises it. Bids are backed by
 * the wallet: the max must fit the available balance and is locked while
 * leading.
 */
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

  const hasBid = context.myMaxAmount !== null;
  const minRequired = Math.max(
    context.minNextBid ?? 1,
    hasBid ? context.myMaxAmount! + 1 : 1
  );
  // a leader's locked max is re-usable when raising their own bid
  const maxAffordable =
    (context.myAvailable ?? 0) +
    (context.isLeading && context.myMaxAmount ? context.myMaxAmount : 0);
  const insufficient = maxAffordable < minRequired;

  return (
    <div className="grid gap-3">
      {context.isLeading ? (
        <Alert className="border-primary/30 text-primary">
          <TrendingUp aria-hidden />
          <AlertTitle>You are the highest bidder</AlertTitle>
          <AlertDescription>
            Your bid: maximum {formatPrice(context.myMaxAmount)} — kept
            private and locked in your wallet while you lead.
          </AlertDescription>
        </Alert>
      ) : hasBid ? (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>You have been outbid</AlertTitle>
          <AlertDescription>
            Another bidder holds a higher maximum than your{" "}
            {formatPrice(context.myMaxAmount)}. Update your bid to get back
            in front.
          </AlertDescription>
        </Alert>
      ) : null}

      {state.formError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>{state.formError}</AlertTitle>
        </Alert>
      )}

      {insufficient && (
        <Alert>
          <PiggyBank aria-hidden />
          <AlertTitle>
            Not enough balance — {formatPrice(minRequired)} needed
          </AlertTitle>
          <AlertDescription>
            You can bid with {formatPrice(maxAffordable)}.{" "}
            <Link
              href="/wallet"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Top up your wallet
            </Link>{" "}
            to join this auction.
          </AlertDescription>
        </Alert>
      )}

      <form action={formAction} className="grid gap-2">
        <Label htmlFor="maxAmount">
          {hasBid ? "Raise your maximum to (Rs)" : "Your maximum bid (Rs)"}
        </Label>
        <div className="flex gap-2">
          <Input
            id="maxAmount"
            name="maxAmount"
            type="number"
            inputMode="numeric"
            min={minRequired}
            step={1}
            placeholder={`${minRequired.toLocaleString("en-IN")} or more`}
            defaultValue={state.values.maxAmount}
            required
            disabled={insufficient}
            className="h-11"
            aria-invalid={!!state.fieldErrors.maxAmount}
            aria-describedby="maxAmount-error"
          />
          <Button
            size="lg"
            type="submit"
            disabled={isPending || insufficient}
            className="h-11"
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Gavel className="size-4" aria-hidden />
            )}
            {hasBid ? "Update bid" : "Place bid"}
          </Button>
        </div>
        <FieldError
          id="maxAmount-error"
          message={state.fieldErrors.maxAmount}
        />
        <p className="text-xs text-muted-foreground">
          Your maximum stays private — we bid the minimum needed and raise
          automatically for you up to it. Wallet available:{" "}
          {formatPrice(context.myAvailable ?? 0)} (
          <Link
            href="/wallet"
            className="underline-offset-4 hover:underline"
          >
            wallet
          </Link>
          ).
        </p>
      </form>
    </div>
  );
}
