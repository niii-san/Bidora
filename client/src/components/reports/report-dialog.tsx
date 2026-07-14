"use client";

import { useState, useTransition } from "react";
import { Flag, Loader2 } from "lucide-react";
import { submitReportAction } from "@/lib/actions/reports";
import {
  REPORT_REASON_LABELS,
  ReportReason,
  ReportTargetType,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const REASONS = Object.entries(REPORT_REASON_LABELS) as [
  ReportReason,
  string,
][];

/** A "Report" button that opens a reason + details dialog. */
export function ReportDialog({
  targetType,
  targetId,
  label,
}: {
  targetType: ReportTargetType;
  targetId: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    if (!reason) return setError("Please choose a reason.");
    setError(null);
    startTransition(async () => {
      const message = await submitReportAction(
        targetType,
        targetId,
        reason,
        details.trim(),
      );
      if (message) return setError(message);
      setDone(true);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setReason("");
          setDetails("");
          setError(null);
          setDone(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-destructive"
        >
          <Flag className="size-4" aria-hidden />
          Report
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report {label}</DialogTitle>
          <DialogDescription>
            Tell us what&apos;s wrong. Our moderators review every report.
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <p className="py-4 text-sm">
            Thanks — your report has been submitted for review.
          </p>
        ) : (
          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label>Reason</Label>
              <Select
                value={reason}
                onValueChange={(value) => setReason(value as ReportReason)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a reason" />
                </SelectTrigger>
                <SelectContent>
                  {REASONS.map(([value, text]) => (
                    <SelectItem key={value} value={value}>
                      {text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="report-details">Details (optional)</Label>
              <Textarea
                id="report-details"
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Add any context that would help us…"
                rows={3}
                maxLength={1000}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        )}

        <DialogFooter>
          {done ? (
            <Button onClick={() => setOpen(false)}>Close</Button>
          ) : (
            <Button onClick={submit} disabled={isPending}>
              {isPending && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              )}
              Submit report
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
