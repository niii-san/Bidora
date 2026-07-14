"use client";

import { useState, useTransition } from "react";
import { Loader2, SendHorizonal } from "lucide-react";
import { sendOrderMessageAction } from "@/lib/actions/messaging";
import { OrderMessage } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function OrderThread({
  orderId,
  initialMessages,
}: {
  orderId: string;
  initialMessages: OrderMessage[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const send = () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setError(null);
    startTransition(async () => {
      const res = await sendOrderMessageAction(orderId, trimmed);
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.message) {
        setMessages((prev) => [...prev, res.message!]);
        setBody("");
      }
    });
  };

  return (
    <div className="grid gap-4">
      {messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No messages yet. Say hello to coordinate the handover.
        </p>
      ) : (
        <ul className="grid gap-2">
          {messages.map((message) => (
            <li
              key={message.id}
              className={cn(
                "flex flex-col",
                message.mine ? "items-end" : "items-start",
              )}
            >
              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                  message.mine
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted",
                )}
              >
                {message.body}
              </div>
              <span className="mt-0.5 px-1 text-[11px] text-muted-foreground">
                {message.mine ? "You" : message.senderName} ·{" "}
                {timeAgo(message.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-2">
        <Textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Write a message…"
          rows={2}
          maxLength={2000}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              send();
            }
          }}
        />
        <div className="flex items-center justify-between gap-3">
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : (
            <span className="text-xs text-muted-foreground">
              Press ⌘/Ctrl + Enter to send
            </span>
          )}
          <Button
            size="sm"
            onClick={send}
            disabled={isPending || !body.trim()}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <SendHorizonal className="size-4" aria-hidden />
            )}
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
