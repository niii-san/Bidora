"use client";

import { useActionState } from "react";
import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import { updateProfileAction } from "@/lib/actions/profile";
import { initialFormState } from "@/lib/form-state";
import { User } from "@/lib/types";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/components/field-error";

export function ProfileForm({ user }: { user: User }) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialFormState
  );

  return (
    <form action={formAction} className="grid gap-5">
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

      <div className="grid gap-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          defaultValue={state.values.fullName ?? user.fullName}
          aria-invalid={!!state.fieldErrors.fullName}
          aria-describedby="fullName-error"
        />
        <FieldError id="fullName-error" message={state.fieldErrors.fullName} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          name="bio"
          rows={4}
          maxLength={500}
          placeholder="Tell buyers a little about yourself and what you sell…"
          defaultValue={state.values.bio ?? user.bio ?? ""}
          aria-invalid={!!state.fieldErrors.bio}
          aria-describedby="bio-error"
        />
        <FieldError id="bio-error" message={state.fieldErrors.bio} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          name="location"
          placeholder="Kathmandu, Nepal"
          defaultValue={state.values.location ?? user.location ?? ""}
          aria-invalid={!!state.fieldErrors.location}
          aria-describedby="location-error"
        />
        <FieldError id="location-error" message={state.fieldErrors.location} />
      </div>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending && (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          )}
          {isPending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
