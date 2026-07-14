"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellOff, CheckCheck } from "lucide-react";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/notifications";
import { AppNotification, NOTIFICATION_TYPE_LABELS } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NotificationsList({ items }: { items: AppNotification[] }) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [, startTransition] = useTransition();

  const hasUnread = list.some((n) => !n.read);

  const open = (item: AppNotification) => {
    if (!item.read) {
      setList((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
      );
      startTransition(() => {
        void markNotificationReadAction(item.id);
      });
    }
    if (item.data?.url) router.push(item.data.url);
  };

  const markAll = () => {
    setList((prev) => prev.map((n) => ({ ...n, read: true })));
    startTransition(() => {
      void markAllNotificationsReadAction();
    });
  };

  if (list.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
        <BellOff className="size-10 text-muted-foreground" aria-hidden />
        <p className="font-medium">No notifications yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Outbid alerts, auction results and account updates will show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {hasUnread && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={markAll}>
            <CheckCheck className="mr-1.5 size-4" aria-hidden />
            Mark all read
          </Button>
        </div>
      )}

      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {list.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => open(item)}
              className={cn(
                "flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-accent",
                !item.read && "bg-primary/5",
              )}
            >
              <span
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  item.read ? "bg-transparent" : "bg-primary",
                )}
                aria-hidden
              />
              <span className="grid flex-1 gap-1">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">{item.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {timeAgo(item.createdAt)}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {item.body}
                </span>
                <span className="text-[11px] uppercase tracking-wide text-muted-foreground/70">
                  {NOTIFICATION_TYPE_LABELS[item.type]}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
