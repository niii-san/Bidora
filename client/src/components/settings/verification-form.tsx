"use client";

import { useActionState, useState } from "react";
import { FileImage, Loader2, TriangleAlert } from "lucide-react";
import { submitVerificationAction } from "@/lib/actions/verification";
import { initialFormState } from "@/lib/form-state";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";

const SELECT_CLASS =
  "border-input h-10 w-full rounded-md border bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

export function VerificationForm() {
  const [state, formAction, isPending] = useActionState(
    submitVerificationAction,
    initialFormState
  );
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <form action={formAction} className="grid gap-5">
      {state.formError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>{state.formError}</AlertTitle>
        </Alert>
      )}

      <div className="grid gap-2">
        <Label htmlFor="documentType">Document type</Label>
        <select
          id="documentType"
          name="documentType"
          className={SELECT_CLASS}
          defaultValue={state.values.documentType ?? ""}
          aria-invalid={!!state.fieldErrors.documentType}
        >
          <option value="">Pick a document…</option>
          <option value="citizenship">Citizenship card</option>
          <option value="passport">Passport</option>
          <option value="driver_license">Driver&apos;s license</option>
          <option value="national_id">National ID</option>
        </select>
        <FieldError
          id="documentType-error"
          message={state.fieldErrors.documentType}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="document">Document photo</Label>
        <Input
          id="document"
          name="document"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-invalid={!!state.fieldErrors.document}
          onChange={(event) =>
            setFileName(event.target.files?.[0]?.name ?? null)
          }
        />
        {fileName && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FileImage className="size-3.5" aria-hidden />
            {fileName}
          </p>
        )}
        <FieldError id="document-error" message={state.fieldErrors.document} />
        <p className="text-xs text-muted-foreground">
          A clear, well-lit photo of the whole document. JPEG, PNG or WebP up
          to 10 MB. It is stored privately and only visible to the reviewing
          moderator.
        </p>
      </div>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {isPending ? "Submitting…" : "Submit for review"}
        </Button>
      </div>
    </form>
  );
}
