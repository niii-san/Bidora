"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { removeListingAction } from "@/lib/actions/admin";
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

/** Staff-only takedown of a live listing (releases holds, notifies seller). */
export function RemoveListingButton({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const remove = () => {
    if (!reason.trim()) return setError("A removal reason is required.");
    setError(null);
    startTransition(async () => {
      const message = await removeListingAction(listingId, reason.trim());
      if (message) return setError(message);
      setOpen(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden />
          Remove listing
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove this listing?</DialogTitle>
          <DialogDescription>
            This cancels the auction, releases any held funds and notifies the
            seller with your reason. It can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-1.5 py-2">
          <Label htmlFor="remove-reason">Reason</Label>
          <Textarea
            id="remove-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Why is this listing being removed?"
            rows={3}
            maxLength={500}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button
            variant="destructive"
            onClick={remove}
            disabled={isPending}
          >
            {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Remove listing
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
