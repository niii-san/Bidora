"use client";

import { useState, useTransition } from "react";
import { Check, Eye, Loader2, X } from "lucide-react";
import { updateDisputeAction } from "@/lib/actions/disputes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Admin mediation: move a dispute to review, resolve it, or reject it. */
export function DisputeActions({
  disputeId,
  canReview,
}: {
  disputeId: string;
  canReview: boolean;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (status: "under_review" | "resolved" | "rejected") =>
    startTransition(async () => {
      setError(await updateDisputeAction(disputeId, status, note.trim()));
    });

  return (
    <div className="grid gap-2">
      <Input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Note to both parties (optional)"
        maxLength={1000}
        className="h-8 text-sm"
      />
      <div className="flex flex-wrap gap-2">
        {canReview && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => run("under_review")}
            disabled={isPending}
          >
            <Eye className="size-3.5" aria-hidden />
            Under review
          </Button>
        )}
        <Button size="sm" onClick={() => run("resolved")} disabled={isPending}>
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <Check className="size-3.5" aria-hidden />
          )}
          Resolve
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="text-destructive hover:text-destructive"
          onClick={() => run("rejected")}
          disabled={isPending}
        >
          <X className="size-3.5" aria-hidden />
          Reject
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
