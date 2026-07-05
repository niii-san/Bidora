"use client";

import { useState, useTransition } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { retractBidAction } from "@/lib/actions/bids";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Admin-only bid retraction (fraud/error). The auction is replayed as
 * if the bid never happened; the reason lands in the audit trail. */
export function BidRetractDialog({
  listingId,
  bidId,
}: {
  listingId: string;
  bidId: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!reason.trim()) {
      setError("A reason is required — it goes in the audit trail");
      return;
    }
    startTransition(async () => {
      const result = await retractBidAction(
        listingId,
        bidId,
        reason.trim()
      );
      setError(result);
      if (!result) {
        setOpen(false);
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
        <Button
          size="sm"
          variant="outline"
          className="text-destructive hover:text-destructive"
        >
          <Undo2 className="size-3.5" aria-hidden />
          Retract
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
            <DialogTitle>Retract this bid?</DialogTitle>
            <DialogDescription>
              The auction&apos;s price, leader and wallet holds are
              recomputed as if the bid never happened. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor={`retract-reason-${bidId}`}>Reason</Label>
            <Textarea
              id={`retract-reason-${bidId}`}
              rows={2}
              maxLength={500}
              placeholder="e.g. Confirmed shill bidding — support ticket #42"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoFocus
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
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              )}
              Retract bid
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
