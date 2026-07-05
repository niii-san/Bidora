"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  Loader2,
  Rocket,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import {
  cancelListingAction,
  deleteListingAction,
  publishListingAction,
} from "@/lib/actions/listings";
import { initialFormState } from "@/lib/form-state";
import { LISTING_STATUS_LABELS, Listing } from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";

const PUBLISHABLE = ["draft", "rejected"];
const CANCELLABLE = ["scheduled", "active"];
const DELETABLE = [
  "draft",
  "rejected",
  "pending_review",
  "scheduled",
  "cancelled",
];

export function PublishCard({ listing }: { listing: Listing }) {
  const [state, publishAction, isPublishing] = useActionState(
    publishListingAction,
    initialFormState
  );
  const [isMutating, startTransition] = useTransition();
  const busy = isPublishing || isMutating;

  const canPublish = PUBLISHABLE.includes(listing.status);
  const canCancel =
    CANCELLABLE.includes(listing.status) && listing.bidCount === 0;
  const canDelete = DELETABLE.includes(listing.status);

  const publishErrors = Object.values(state.fieldErrors);

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">Status</span>
        <Badge variant={listing.status === "active" ? "default" : "secondary"}>
          {LISTING_STATUS_LABELS[listing.status]}
        </Badge>
        {listing.status === "active" && (
          <Link
            href={`/listings/${listing.id}`}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View live listing
          </Link>
        )}
      </div>

      {listing.status === "rejected" && listing.rejectionReason && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>Rejected by moderation</AlertTitle>
          <AlertDescription>
            {listing.rejectionReason} — fix the listing and publish again.
          </AlertDescription>
        </Alert>
      )}
      {listing.status === "pending_review" && (
        <Alert>
          <CheckCircle2 aria-hidden />
          <AlertTitle>Awaiting moderator review</AlertTitle>
          <AlertDescription>
            Your listing will go live once a moderator approves it.
          </AlertDescription>
        </Alert>
      )}

      {(state.formError || publishErrors.length > 0) && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>
            {state.formError ?? "The listing isn't ready to publish yet"}
          </AlertTitle>
          {publishErrors.length > 0 && (
            <AlertDescription>
              <ul className="list-disc pl-4">
                {publishErrors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </AlertDescription>
          )}
        </Alert>
      )}
      {state.success && (
        <Alert className="border-primary/30 text-primary">
          <CheckCircle2 aria-hidden />
          <AlertTitle>{state.success}</AlertTitle>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2">
        {canPublish && (
          <form action={publishAction}>
            <input type="hidden" name="listingId" value={listing.id} />
            <Button type="submit" disabled={busy}>
              {isPublishing ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Rocket className="size-4" aria-hidden />
              )}
              {isPublishing ? "Publishing…" : "Publish listing"}
            </Button>
          </form>
        )}

        {canCancel && (
          <ConfirmDialog
            title="Cancel this auction?"
            description="The listing comes off the marketplace. You can't reopen a cancelled auction, but you can delete it afterwards."
            confirmLabel="Cancel auction"
            destructive
            onConfirm={() =>
              startTransition(() => cancelListingAction(listing.id))
            }
            trigger={
              <Button variant="outline" disabled={busy}>
                <Ban className="size-4" aria-hidden />
                Cancel auction
              </Button>
            }
          />
        )}

        {canDelete && (
          <ConfirmDialog
            title="Delete this listing permanently?"
            description="The listing and its photos are removed for good. This cannot be undone."
            confirmLabel="Delete listing"
            destructive
            onConfirm={() =>
              startTransition(() => deleteListingAction(listing.id))
            }
            trigger={
              <Button variant="destructive" disabled={busy}>
                <Trash2 className="size-4" aria-hidden />
                Delete
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}
