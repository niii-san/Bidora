import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** The verified-seller badge shown next to a user's name. */
export function VerifiedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground",
        className
      )}
      title="Verified seller"
    >
      <BadgeCheck className="size-3.5" aria-hidden />
      Verified seller
    </span>
  );
}
