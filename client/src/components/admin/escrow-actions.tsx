"use client";

import { useState, useTransition } from "react";
import { Loader2, RotateCcw, SendHorizonal } from "lucide-react";
import {
  refundEscrowAction,
  releaseEscrowAction,
} from "@/lib/actions/wallet";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";

/** Admin decision on a held escrow: pay the seller or refund the buyer. */
export function EscrowActions({
  escrowId,
  amountLabel,
  sellerName,
  buyerName,
}: {
  escrowId: string;
  amountLabel: string;
  sellerName: string;
  buyerName: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (action: (id: string) => Promise<string | null>) =>
    startTransition(async () => setError(await action(escrowId)));

  return (
    <div className="grid justify-items-end gap-1">
      <div className="flex gap-2">
        <ConfirmDialog
          title="Release escrow to the seller?"
          description={`${amountLabel} will be credited to ${sellerName}'s wallet. Do this once the item is delivered — it cannot be undone.`}
          confirmLabel="Release to seller"
          onConfirm={() => run(releaseEscrowAction)}
          trigger={
            <Button size="sm" disabled={isPending}>
              {isPending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <SendHorizonal className="size-3.5" aria-hidden />
              )}
              Release to seller
            </Button>
          }
        />
        <ConfirmDialog
          title="Refund escrow to the buyer?"
          description={`${amountLabel} will be returned to ${buyerName}'s wallet. Do this when the sale falls through — it cannot be undone.`}
          confirmLabel="Refund buyer"
          destructive
          onConfirm={() => run(refundEscrowAction)}
          trigger={
            <Button
              size="sm"
              variant="outline"
              className="text-destructive hover:text-destructive"
              disabled={isPending}
            >
              <RotateCcw className="size-3.5" aria-hidden />
              Refund buyer
            </Button>
          }
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
