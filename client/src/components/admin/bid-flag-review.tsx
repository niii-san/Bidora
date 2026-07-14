"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { reviewBidFlagAction } from "@/lib/actions/bid-flags";
import { Button } from "@/components/ui/button";

export function BidFlagReview({ flagId }: { flagId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const review = () =>
    startTransition(async () => {
      setError(await reviewBidFlagAction(flagId));
    });

  return (
    <div className="grid justify-items-end gap-1">
      <Button size="sm" variant="outline" onClick={review} disabled={isPending}>
        {isPending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Check className="size-3.5" aria-hidden />
        )}
        Mark reviewed
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
