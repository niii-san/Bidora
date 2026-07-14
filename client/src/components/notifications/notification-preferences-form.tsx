"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateNotificationPreferencesAction } from "@/lib/actions/notifications";
import {
  NOTIFICATION_TYPE_LABELS,
  NotificationPreferences,
  NotificationType,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export function NotificationPreferencesForm({
  initial,
  mutableTypes,
}: {
  initial: NotificationPreferences;
  mutableTypes: NotificationType[];
}) {
  const [emailEnabled, setEmailEnabled] = useState(initial.emailEnabled);
  const [mutedInApp, setMutedInApp] = useState<Set<NotificationType>>(
    new Set(initial.mutedInApp),
  );
  const [mutedEmail, setMutedEmail] = useState<Set<NotificationType>>(
    new Set(initial.mutedEmail),
  );
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const toggle = (
    set: Set<NotificationType>,
    setter: (next: Set<NotificationType>) => void,
    type: NotificationType,
    enabled: boolean,
  ) => {
    const next = new Set(set);
    // switch is "on" = channel enabled = NOT muted
    if (enabled) next.delete(type);
    else next.add(type);
    setter(next);
    setStatus("idle");
  };

  const save = () => {
    setStatus("idle");
    setError(null);
    startTransition(async () => {
      const message = await updateNotificationPreferencesAction({
        emailEnabled,
        mutedInApp: [...mutedInApp],
        mutedEmail: [...mutedEmail],
      });
      if (message) {
        setError(message);
        setStatus("error");
      } else {
        setStatus("saved");
      }
    });
  };

  return (
    <div className="grid gap-5">
      <label className="flex items-center justify-between gap-4">
        <span className="grid gap-0.5">
          <span className="text-sm font-medium">Email notifications</span>
          <span className="text-xs text-muted-foreground">
            Master switch for all emails. Critical alerts (won auctions,
            payments, disputes) always show in-app.
          </span>
        </span>
        <Switch
          checked={emailEnabled}
          onCheckedChange={(value) => {
            setEmailEnabled(value);
            setStatus("idle");
          }}
        />
      </label>

      <div className="overflow-hidden rounded-lg border">
        <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground">
          <span>Event</span>
          <span className="w-14 text-center">In-app</span>
          <span className="w-14 text-center">Email</span>
        </div>
        <ul className="divide-y">
          {mutableTypes.map((type) => (
            <li
              key={type}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-x-6 px-4 py-3"
            >
              <span className="text-sm">
                {NOTIFICATION_TYPE_LABELS[type]}
              </span>
              <span className="flex w-14 justify-center">
                <Switch
                  checked={!mutedInApp.has(type)}
                  onCheckedChange={(value) =>
                    toggle(mutedInApp, setMutedInApp, type, value)
                  }
                  aria-label={`In-app ${NOTIFICATION_TYPE_LABELS[type]}`}
                />
              </span>
              <span className="flex w-14 justify-center">
                <Switch
                  checked={emailEnabled && !mutedEmail.has(type)}
                  disabled={!emailEnabled}
                  onCheckedChange={(value) =>
                    toggle(mutedEmail, setMutedEmail, type, value)
                  }
                  aria-label={`Email ${NOTIFICATION_TYPE_LABELS[type]}`}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={isPending} size="sm">
          {isPending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
          Save preferences
        </Button>
        {status === "saved" && (
          <span className="text-sm text-primary">Saved.</span>
        )}
        {status === "error" && (
          <span className="text-sm text-destructive">
            {error ?? "Could not save."}
          </span>
        )}
      </div>
    </div>
  );
}
