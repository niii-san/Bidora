"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { io, type Socket } from "socket.io-client";
import { getRealtimeTicketAction } from "@/lib/actions/realtime";
import {
  fetchNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/notifications";
import { AppNotification } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "http://localhost:8080";
const PANEL_LIMIT = 12;

export function NotificationBell({
  initialUnread,
  initialItems,
}: {
  initialUnread: number;
  initialItems: AppNotification[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[]>(initialItems);
  const [unread, setUnread] = useState(initialUnread);
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Live push: subscribe to the user's private socket room for new
  // notifications. The ticket is minted server-side so the auth cookie
  // never reaches the browser.
  useEffect(() => {
    let disposed = false;
    let socket: Socket | null = null;

    (async () => {
      const ticket = await getRealtimeTicketAction();
      if (disposed || !ticket) return;

      socket = io(WS_URL, { auth: { ticket }, withCredentials: true });

      socket.on("notification:new", (payload: AppNotification) => {
        setItems((prev) =>
          [payload, ...prev.filter((n) => n.id !== payload.id)].slice(
            0,
            PANEL_LIMIT,
          ),
        );
        setUnread((count) => count + 1);
      });
    })();

    return () => {
      disposed = true;
      socket?.disconnect();
    };
  }, []);

  // Close the panel on an outside click.
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    // refresh from the server when opening so the panel is never stale
    if (next) {
      const page = await fetchNotificationsAction(1);
      setItems(page.notifications.slice(0, PANEL_LIMIT));
      setUnread(page.unread);
    }
  };

  const openNotification = (item: AppNotification) => {
    if (!item.read) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
      );
      setUnread((count) => Math.max(0, count - 1));
      startTransition(() => {
        void markNotificationReadAction(item.id);
      });
    }
    setOpen(false);
    if (item.data?.url) router.push(item.data.url);
  };

  const markAll = () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
    startTransition(() => {
      void markAllNotificationsReadAction();
    });
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={toggle}
        className="relative flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-lg border bg-popover shadow-lg">
          <div className="flex items-center justify-between border-b px-4 py-2.5">
            <span className="text-sm font-semibold">Notifications</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <CheckCheck className="size-3.5" aria-hidden />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                You&apos;re all caught up.
              </p>
            ) : (
              <ul className="divide-y">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => openNotification(item)}
                      className={cn(
                        "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-accent",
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
                      <span className="grid gap-0.5">
                        <span className="text-sm font-medium leading-snug">
                          {item.title}
                        </span>
                        <span className="line-clamp-2 text-xs text-muted-foreground">
                          {item.body}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {timeAgo(item.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t px-4 py-2.5 text-center text-sm font-medium text-primary hover:bg-accent"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
