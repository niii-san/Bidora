"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { resolveReportAction } from "@/lib/actions/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Moderator decision on an open report: action it or dismiss it. */
export function ReportActions({ reportId }: { reportId: string }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (decision: "resolved" | "dismissed") =>
    startTransition(async () => {
      setError(await resolveReportAction(reportId, decision, note.trim()));
    });

  return (
    <div className="grid gap-2">
      <Input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Resolution note (optional)"
        maxLength={500}
        className="h-8 text-sm"
      />
      <div className="flex gap-2">
        <Button size="sm" onClick={() => run("resolved")} disabled={isPending}>
          {isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <Check className="size-3.5" aria-hidden />
          )}
          Action taken
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => run("dismissed")}
          disabled={isPending}
        >
          <X className="size-3.5" aria-hidden />
          Dismiss
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
