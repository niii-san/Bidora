"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import {
  addListingImagesAction,
  deleteListingImageAction,
  reorderListingImagesAction,
} from "@/lib/actions/listings";
import { initialFormState } from "@/lib/form-state";
import { Listing } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function ImageManager({
  listing,
  locked,
}: {
  listing: Listing;
  /** true once bids exist — no removing/reordering */
  locked: boolean;
}) {
  const [state, formAction, isUploading] = useActionState(
    addListingImagesAction,
    initialFormState
  );
  const [isMutating, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const images = listing.images;
  const canAddMore = images.length < 8;

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const ids = images.map((image) => image.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    startTransition(async () => {
      setActionError(await reorderListingImagesAction(listing.id, ids));
    });
  };

  const remove = (imageId: string) => {
    startTransition(async () => {
      setActionError(await deleteListingImageAction(listing.id, imageId));
    });
  };

  const error = state.formError ?? actionError;
  const busy = isUploading || isMutating;

  return (
    <div className="grid gap-4">
      {error && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>{error}</AlertTitle>
        </Alert>
      )}

      {images.length === 0 ? (
        <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          No photos yet — a listing needs at least 1 photo to go live.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((image, index) => (
            <div
              key={image.id}
              className="group relative overflow-hidden rounded-lg border bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl(image.thumbnailUrl) ?? undefined}
                alt={`Photo ${index + 1}`}
                className="aspect-square size-full object-cover"
              />
              {index === 0 && (
                <Badge className="absolute top-1.5 left-1.5">Cover</Badge>
              )}
              {!locked && (
                <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="size-7"
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                    aria-label="Move image left"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="size-7"
                    disabled={busy || index === images.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label="Move image right"
                  >
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="size-7"
                    disabled={busy}
                    onClick={() => remove(image.id)}
                    aria-label="Delete image"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {canAddMore && (
        <form ref={formRef} action={formAction}>
          <input type="hidden" name="listingId" value={listing.id} />
          <input
            ref={inputRef}
            type="file"
            name="images"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={() => formRef.current?.requestSubmit()}
          />
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="size-4" aria-hidden />
            )}
            {isUploading ? "Uploading…" : `Add photos (${images.length}/8)`}
          </Button>
        </form>
      )}

      {locked && (
        <p className="text-xs text-muted-foreground">
          Bidding has started — photos can be added but not removed or
          reordered.
        </p>
      )}
    </div>
  );
}
