"use client";

import { useActionState, useRef, useState } from "react";
import { Camera, Loader2, TriangleAlert } from "lucide-react";
import { updateAvatarAction } from "@/lib/actions/profile";
import { initialFormState } from "@/lib/form-state";
import { User } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function AvatarForm({ user }: { user: User }) {
  const [state, formAction, isPending] = useActionState(
    updateAvatarAction,
    initialFormState
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const avatarSrc = preview ?? mediaUrl(user.avatarUrl);

  return (
    <form ref={formRef} action={formAction} className="grid gap-4">
      {state.formError && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>{state.formError}</AlertTitle>
        </Alert>
      )}

      <div className="flex items-center gap-4">
        <Avatar className="size-20 border">
          {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
          <AvatarFallback className="bg-accent text-accent-foreground text-xl font-semibold">
            {initials(user.fullName)}
          </AvatarFallback>
        </Avatar>

        <div className="grid gap-2">
          <input
            ref={inputRef}
            type="file"
            name="avatar"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setPreview(URL.createObjectURL(file));
              formRef.current?.requestSubmit();
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => inputRef.current?.click()}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Camera className="size-4" aria-hidden />
            )}
            {isPending ? "Uploading…" : "Change photo"}
          </Button>
          <p className="text-xs text-muted-foreground">
            JPEG, PNG or WebP, up to 5 MB.
          </p>
        </div>
      </div>
    </form>
  );
}
