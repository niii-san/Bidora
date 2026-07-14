"use client";

import { useState, useTransition } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { openDisputeAction } from "@/lib/actions/disputes";
import {
  DISPUTE_REASON_LABELS,
  DISPUTE_STATUS_LABELS,
  Dispute,
  DisputeReason,
} from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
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

const REASONS = Object.entries(DISPUTE_REASON_LABELS) as [
  DisputeReason,
  string,
][];

const STATUS_VARIANT: Record<
  Dispute["status"],
  "default" | "secondary" | "outline" | "destructive"
> = {
  open: "default",
  under_review: "default",
  resolved: "secondary",
  rejected: "outline",
};

export function OrderDisputeSection({
  orderId,
  initialDispute,
  canOpen,
}: {
  orderId: string;
  initialDispute: Dispute | null;
  canOpen: boolean;
}) {
  const [dispute, setDispute] = useState(initialDispute);

  if (dispute) {
    return (
      <div className="grid gap-2 rounded-lg border p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-medium">
            <ShieldAlert className="size-4 text-primary" aria-hidden />
            Dispute · {DISPUTE_REASON_LABELS[dispute.reason]}
          </span>
          <Badge variant={STATUS_VARIANT[dispute.status]}>
            {DISPUTE_STATUS_LABELS[dispute.status]}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{dispute.details}</p>
        <p className="text-xs text-muted-foreground">
          Opened by {dispute.openedBy.fullName} · {timeAgo(dispute.createdAt)}
        </p>
        {dispute.resolutionNote && (
          <div className="mt-1 rounded-md bg-muted/60 p-3">
            <p className="text-xs font-medium text-muted-foreground">
              Admin note
            </p>
            <p className="text-sm">{dispute.resolutionNote}</p>
          </div>
        )}
      </div>
    );
  }

  if (!canOpen) {
    return (
      <p className="text-sm text-muted-foreground">
        No dispute on this order.
      </p>
    );
  }

  return <OpenDisputeDialog orderId={orderId} onOpened={setDispute} />;
}

function OpenDisputeDialog({
  orderId,
  onOpened,
}: {
  orderId: string;
  onOpened: (dispute: Dispute) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<DisputeReason | "">("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = () => {
    if (!reason) return setError("Please choose a reason.");
    if (!details.trim()) return setError("Please describe the problem.");
    setError(null);
    startTransition(async () => {
      const message = await openDisputeAction(orderId, reason, details.trim());
      if (message) return setError(message);
      // optimistic local dispute; server revalidates the page too
      onOpened({
        id: "pending",
        orderId,
        listing: { id: "", title: "" },
        openedBy: { id: "", fullName: "You" },
        reason,
        details: details.trim(),
        status: "open",
        resolutionNote: null,
        resolvedAt: null,
        createdAt: new Date().toISOString(),
      });
      setOpen(false);
    });
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">
        Something wrong with this order? Open a dispute and an admin will step
        in.
      </p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="w-fit">
            <ShieldAlert className="size-4" aria-hidden />
            Open a dispute
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Open a dispute</DialogTitle>
            <DialogDescription>
              Tell us what went wrong. An admin will review and mediate.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label>Reason</Label>
              <Select
                value={reason}
                onValueChange={(value) => setReason(value as DisputeReason)}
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
              <Label htmlFor="dispute-details">Details</Label>
              <Textarea
                id="dispute-details"
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Describe the issue…"
                rows={4}
                maxLength={2000}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button onClick={submit} disabled={isPending}>
              {isPending && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              )}
              Open dispute
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
