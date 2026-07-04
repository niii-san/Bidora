"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { ListingImage } from "@/lib/types";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/lib/utils";

export function ImageGallery({
  images,
  title,
}: {
  images: ListingImage[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = images[activeIndex];

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl border bg-muted text-muted-foreground">
        <ImageOff className="size-10" aria-hidden />
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="overflow-hidden rounded-xl border bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mediaUrl(active.url) ?? undefined}
          alt={`${title} — photo ${activeIndex + 1}`}
          className="aspect-[4/3] size-full object-contain"
        />
      </div>

      {images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={cn(
                "size-16 overflow-hidden rounded-lg border-2 transition-colors",
                index === activeIndex
                  ? "border-primary"
                  : "border-transparent hover:border-border"
              )}
              aria-label={`Show photo ${index + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl(image.thumbnailUrl) ?? undefined}
                alt=""
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
