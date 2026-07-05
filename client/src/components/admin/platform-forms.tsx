"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import {
  saveBidTiersAction,
  updatePlatformSettingsAction,
} from "@/lib/actions/admin";
import { BidTier, PlatformSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function PreModerationForm({
  settings,
}: {
  settings: PlatformSettings;
}) {
  const [isPending, startTransition] = useTransition();
  const [enabled, setEnabled] = useState(settings.preModerationEnabled);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-3">
        <Switch
          id="preModeration"
          checked={enabled}
          disabled={isPending}
          onCheckedChange={(next) => {
            setEnabled(next);
            startTransition(async () => {
              const error = await updatePlatformSettingsAction(next);
              setMessage(
                error ??
                  (next
                    ? "Pre-moderation enabled — new listings now queue for review"
                    : "Pre-moderation disabled — listings publish instantly")
              );
              if (error) setEnabled(!next);
            });
          }}
        />
        <Label htmlFor="preModeration" className="font-normal">
          Require moderator approval before a listing goes live
        </Label>
        {isPending && (
          <Loader2
            className="size-4 animate-spin text-muted-foreground"
            aria-hidden
          />
        )}
      </div>
      {message && <p className="text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}

interface TierDraft {
  upToAmount: string;
  increment: string;
}

export function BidTiersEditor({ tiers }: { tiers: BidTier[] }) {
  const [isPending, startTransition] = useTransition();
  const [rows, setRows] = useState<TierDraft[]>(
    tiers.map((tier) => ({
      upToAmount: tier.upToAmount?.toString() ?? "",
      increment: tier.increment.toString(),
    }))
  );
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const update = (index: number, field: keyof TierDraft, value: string) => {
    setRows((current) =>
      current.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      )
    );
  };

  return (
    <div className="grid max-w-md gap-3">
      <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-2 text-xs font-medium text-muted-foreground">
        <span>While price is below (Rs)</span>
        <span>Minimum raise (Rs)</span>
        <span />
      </div>

      {rows.map((row, index) => {
        const isLast = index === rows.length - 1;
        return (
          <div
            key={index}
            className="grid grid-cols-[1fr_1fr_auto] items-center gap-2"
          >
            <Input
              type="number"
              min={1}
              value={row.upToAmount}
              placeholder={isLast ? "∞ (catch-all)" : "e.g. 10000"}
              disabled={isLast}
              onChange={(event) =>
                update(index, "upToAmount", event.target.value)
              }
              className="h-9"
            />
            <Input
              type="number"
              min={1}
              value={row.increment}
              onChange={(event) =>
                update(index, "increment", event.target.value)
              }
              className="h-9"
            />
            <Button
              size="icon"
              variant="ghost"
              className="size-8 text-destructive hover:text-destructive"
              disabled={isPending || isLast}
              onClick={() =>
                setRows((current) => current.filter((_, i) => i !== index))
              }
              aria-label="Remove tier"
            >
              <Trash2 className="size-3.5" aria-hidden />
            </Button>
          </div>
        );
      })}

      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() =>
            setRows((current) => [
              ...current.slice(0, -1),
              { upToAmount: "", increment: "" },
              current[current.length - 1],
            ])
          }
        >
          <Plus className="size-4" aria-hidden />
          Add tier
        </Button>
        <Button
          size="sm"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const tiersInput = rows.map((row, index) => ({
                upToAmount:
                  index === rows.length - 1
                    ? null
                    : Number(row.upToAmount || 0),
                increment: Number(row.increment || 0),
              }));
              const error = await saveBidTiersAction(tiersInput);
              setIsError(error !== null);
              setMessage(error ?? "Bid increment ladder saved");
            })
          }
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          Save ladder
        </Button>
      </div>

      {message && (
        <p
          className={
            isError ? "text-sm text-destructive" : "text-xs text-muted-foreground"
          }
        >
          {message}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        The last tier is the catch-all for any price above the highest bound.
      </p>
    </div>
  );
}
