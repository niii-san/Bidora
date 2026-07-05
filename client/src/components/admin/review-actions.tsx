"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Approve / reject-with-reason controls for staff queues. The actions are
 * bound server actions returning an error message or null.
 */
export function ReviewActions({
  approveAction,
  rejectAction,
  rejectPlaceholder,
}: {
  approveAction: () => Promise<string | null>;
  rejectAction: (reason: string) => Promise<string | null>;
  rejectPlaceholder: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => setError(await approveAction()))
          }
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Check className="size-4" aria-hidden />
          )}
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => setShowReject((value) => !value)}
        >
          <X className="size-4" aria-hidden />
          Reject
        </Button>
      </div>

      {showReject && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!reason.trim()) {
              setError("A rejection reason is required");
              return;
            }
            startTransition(async () =>
              setError(await rejectAction(reason.trim()))
            );
          }}
        >
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={rejectPlaceholder}
            maxLength={500}
            className="h-9"
          />
          <Button
            type="submit"
            size="sm"
            variant="destructive"
            disabled={isPending}
          >
            Confirm
          </Button>
        </form>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
