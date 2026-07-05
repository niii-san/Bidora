"use client";

import { useState, useTransition } from "react";
import { Loader2, Wallet } from "lucide-react";
import { adjustBalanceAction } from "@/lib/actions/wallet";
import { Button } from "@/components/ui/button";

/** Admin-only manual wallet credit/debit (eSewa isn't integrated yet;
 * failed top-ups get fixed here). Reason is mandatory — it's audited. */
export function BalanceAdjustButton({ userId }: { userId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid justify-items-end gap-1">
      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={() => {
          const rawAmount = window.prompt(
            "Adjust wallet balance by how many rupees?\n(negative number to deduct, e.g. -500)"
          );
          if (rawAmount === null) return;
          const amount = Number(rawAmount.trim());
          if (!Number.isInteger(amount) || amount === 0) {
            setError("Enter a non-zero whole number of rupees");
            return;
          }
          const reason = window.prompt(
            "Reason (required — recorded in the ledger and audit trail):"
          );
          if (reason === null) return;
          if (!reason.trim()) {
            setError("A reason is required");
            return;
          }
          startTransition(async () =>
            setError(
              await adjustBalanceAction(userId, amount, reason.trim())
            )
          );
        }}
      >
        {isPending ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <Wallet className="size-3.5" aria-hidden />
        )}
        Balance
      </Button>
      {error && (
        <p className="max-w-48 text-right text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
