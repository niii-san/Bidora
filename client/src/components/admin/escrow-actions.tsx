"use client";

import { useState, useTransition } from "react";
import { Loader2, RotateCcw, SendHorizonal } from "lucide-react";
import {
  refundEscrowAction,
  releaseEscrowAction,
} from "@/lib/actions/wallet";
import { Button } from "@/components/ui/button";

/** Admin decision on a held escrow: pay the seller or refund the buyer. */
export function EscrowActions({ escrowId }: { escrowId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (
    action: (id: string) => Promise<string | null>,
    confirmText: string
  ) => {
    if (!window.confirm(confirmText)) return;
    startTransition(async () => setError(await action(escrowId)));
  };

  return (
    <div className="grid justify-items-end gap-1">
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={isPending}
          onClick={() =>
            run(
              releaseEscrowAction,
              "Release this escrow to the seller? (item delivered)"
            )
          }
        >
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <SendHorizonal className="size-3.5" aria-hidden />
          )}
          Release to seller
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="text-destructive hover:text-destructive"
          disabled={isPending}
          onClick={() =>
            run(
              refundEscrowAction,
              "Refund this escrow to the buyer? (sale fell through)"
            )
          }
        >
          <RotateCcw className="size-3.5" aria-hidden />
          Refund buyer
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
