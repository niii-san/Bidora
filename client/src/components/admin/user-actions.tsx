"use client";

import { useState, useTransition } from "react";
import { Ban, Loader2, Undo2 } from "lucide-react";
import {
  changeUserRoleAction,
  suspendUserAction,
  unsuspendUserAction,
} from "@/lib/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ROLES = ["user", "moderator", "admin"] as const;

export function UserActions({
  userId,
  status,
  role,
  isSelf,
}: {
  userId: string;
  status: "active" | "suspended";
  role: "user" | "moderator" | "admin";
  isSelf: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [showReason, setShowReason] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState(role);

  if (isSelf) {
    return <span className="text-xs text-muted-foreground">You</span>;
  }

  const changeRole = (next: (typeof ROLES)[number]) => {
    const previous = currentRole;
    setCurrentRole(next);
    startTransition(async () => {
      const message = await changeUserRoleAction(userId, next);
      if (message) {
        setError(message);
        setCurrentRole(previous);
      }
    });
  };

  return (
    <div className="grid justify-items-end gap-2">
      <div className="flex items-center gap-2">
        <Select
          value={currentRole}
          onValueChange={(value) =>
            changeRole(value as (typeof ROLES)[number])
          }
          disabled={isPending}
        >
          <SelectTrigger className="h-8 w-32 text-xs capitalize">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLES.map((r) => (
              <SelectItem key={r} value={r} className="capitalize">
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {status === "suspended" ? (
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
        ) : currentRole !== "admin" && !showReason ? (
          <Button
            size="sm"
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={() => setShowReason(true)}
          >
            <Ban className="size-4" aria-hidden />
            Suspend
          </Button>
        ) : null}
      </div>

      {showReason && status === "active" && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () => {
              const message = await suspendUserAction(userId, reason.trim());
              setError(message);
              if (!message) setShowReason(false);
            });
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
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
