"use client";

import { useState, useTransition } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { retractBidAction } from "@/lib/actions/bids";
import { Button } from "@/components/ui/button";

/** Admin-only: void a bid (fraud/error). Asks for the mandatory audit
 * reason, then the API replays the auction without the bid. */
export function BidRetractButton({
  listingId,
  bidId,
}: {
  listingId: string;
  bidId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid justify-items-end gap-1">
      <Button
        size="sm"
        variant="outline"
        className="text-destructive hover:text-destructive"
        disabled={isPending}
        onClick={() => {
          const reason = window.prompt(
            "Retract this bid? The auction price and leader will be recomputed as if it never happened.\n\nReason (required, kept in the audit trail):"
          );
          if (reason === null) return;
          if (!reason.trim()) {
            setError("A reason is required");
            return;
          }
          startTransition(async () =>
            setError(await retractBidAction(listingId, bidId, reason.trim()))
          );
        }}
      >
        {isPending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Undo2 className="size-3.5" aria-hidden />
        )}
        Retract
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
