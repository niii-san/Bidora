"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { setWatchAction } from "@/lib/actions/watchlist";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface WatchButtonProps {
  listingId: string;
  initialWatched: boolean;
  /** "icon" is the compact heart overlay on cards; "full" is the labelled
   *  button on the listing detail page. */
  variant?: "icon" | "full";
  initialCount?: number;
  className?: string;
}

export function WatchButton({
  listingId,
  initialWatched,
  variant = "icon",
  initialCount,
  className,
}: WatchButtonProps) {
  const [watched, setWatched] = useState(initialWatched);
  const [count, setCount] = useState(initialCount ?? 0);
  const [pending, startTransition] = useTransition();

  function toggle(event: React.MouseEvent) {
    // cards wrap the whole tile in a <Link> — don't navigate on save
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;

    const next = !watched;
    setWatched(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));

    startTransition(async () => {
      const result = await setWatchAction(listingId, next);
      if (!result.ok) {
        // revert on failure
        setWatched(!next);
        setCount((c) => Math.max(0, c + (next ? -1 : 1)));
      } else if (result.watcherCount !== null) {
        setCount(result.watcherCount);
      }
    });
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={watched}
        aria-label={watched ? "Remove from watchlist" : "Add to watchlist"}
        className={cn(
          "absolute top-2 right-2 z-10 flex size-8 items-center justify-center rounded-full border bg-background/90 text-muted-foreground shadow-sm backdrop-blur transition hover:bg-background hover:text-foreground",
          watched && "text-primary",
          pending && "opacity-70",
          className,
        )}
      >
        <Heart className={cn("size-4", watched && "fill-current")} aria-hidden />
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant={watched ? "secondary" : "outline"}
      onClick={toggle}
      disabled={pending}
      className={cn("h-11", className)}
    >
      <Heart
        className={cn("size-4", watched && "fill-current text-primary")}
        aria-hidden
      />
      {watched ? "Watching" : "Watch"}
      {count > 0 && (
        <span className="text-muted-foreground tabular-nums">· {count}</span>
      )}
    </Button>
  );
}
