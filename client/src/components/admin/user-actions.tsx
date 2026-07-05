"use client";

import { useState, useTransition } from "react";
import { Ban, Loader2, Undo2 } from "lucide-react";
import {
  suspendUserAction,
  unsuspendUserAction,
} from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function UserActions({
  userId,
  status,
  role,
}: {
  userId: string;
  status: "active" | "suspended";
  role: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [showReason, setShowReason] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (role === "admin") {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  if (status === "suspended") {
    return (
      <div className="grid justify-items-end gap-1">
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() =>
            startTransition(async () =>
              setError(await unsuspendUserAction(userId))
            )
          }
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Undo2 className="size-4" aria-hidden />
          )}
          Unsuspend
        </Button>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="grid justify-items-end gap-2">
      {showReason ? (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () =>
              setError(await suspendUserAction(userId, reason.trim()))
            );
          }}
        >
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Reason (optional)"
            maxLength={500}
            className="h-8 w-48"
          />
          <Button
            type="submit"
            size="sm"
            variant="destructive"
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              "Confirm"
            )}
          </Button>
        </form>
      ) : (
        <Button
          size="sm"
          variant="outline"
          className="text-destructive hover:text-destructive"
          onClick={() => setShowReason(true)}
        >
          <Ban className="size-4" aria-hidden />
          Suspend
        </Button>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
