"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import { updateDescriptionAction } from "@/lib/actions/listings";
import { initialFormState } from "@/lib/form-state";
import { Listing } from "@/lib/types";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/components/field-error";

/** The only field that stays editable once bidding has started. */
export function DescriptionForm({ listing }: { listing: Listing }) {
  const [state, formAction, isPending] = useActionState(
    updateDescriptionAction,
    initialFormState
  );

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="listingId" value={listing.id} />

      {state.formError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>{state.formError}</AlertTitle>
        </Alert>
      )}
      {state.success && (
        <Alert className="border-primary/30 text-primary">
          <CheckCircle2 aria-hidden />
          <AlertTitle>{state.success}</AlertTitle>
        </Alert>
      )}

      <Alert>
        <TriangleAlert aria-hidden />
        <AlertTitle>
          Bidding has started — only the description can be edited now.
        </AlertTitle>
      </Alert>

      <div className="grid gap-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          rows={6}
          defaultValue={listing.description ?? ""}
          aria-invalid={!!state.fieldErrors.description}
          aria-describedby="description-error"
        />
        <FieldError
          id="description-error"
          message={state.fieldErrors.description}
        />
      </div>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {isPending ? "Saving…" : "Save description"}
        </Button>
      </div>
    </form>
  );
}
