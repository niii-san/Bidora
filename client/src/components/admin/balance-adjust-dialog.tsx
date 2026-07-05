"use client";

import { useState, useTransition } from "react";
import { Loader2, Wallet } from "lucide-react";
import { adjustBalanceAction } from "@/lib/actions/wallet";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Admin-only manual wallet credit/debit (eSewa isn't integrated yet;
 * failed top-ups get fixed here). Reason is mandatory — it's audited. */
export function BalanceAdjustDialog({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const value = Number(amount.trim());
    if (!Number.isInteger(value) || value === 0) {
      setError("Enter a non-zero whole number of rupees");
      return;
    }
    if (!reason.trim()) {
      setError("A reason is required — it goes in the audit trail");
      return;
    }
    startTransition(async () => {
      const result = await adjustBalanceAction(userId, value, reason.trim());
      setError(result);
      if (!result) {
        setOpen(false);
        setAmount("");
        setReason("");
      }
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Wallet className="size-3.5" aria-hidden />
          Balance
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className="grid gap-4"
        >
          <DialogHeader>
            <DialogTitle>Adjust wallet balance</DialogTitle>
            <DialogDescription>
              Credit or debit {userName}&apos;s wallet. Debits can&apos;t
              touch funds locked in bids. Recorded in the user&apos;s
              ledger and the audit trail.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor={`amount-${userId}`}>Amount (Rs)</Label>
            <Input
              id={`amount-${userId}`}
              type="number"
              step={1}
              placeholder="e.g. 5000 — negative to deduct"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`reason-${userId}`}>Reason</Label>
            <Textarea
              id={`reason-${userId}`}
              rows={2}
              maxLength={500}
              placeholder="e.g. eSewa top-up failed to arrive — ref #1234"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              )}
              Apply adjustment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
