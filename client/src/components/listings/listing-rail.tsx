import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Listing } from "@/lib/types";
import { ListingCard } from "@/components/listings/listing-card";

/** A horizontally scrollable row of listings for homepage discovery rails. */
export function ListingRail({
  title,
  icon: Icon,
  href,
  listings,
}: {
  title: string;
  icon: LucideIcon;
  href: string;
  listings: Listing[];
}) {
  if (listings.length === 0) return null;

  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Icon className="size-5 text-primary" aria-hidden />
          {title}
        </h2>
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          View all
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2">
        {listings.map((listing) => (
          <div
            key={listing.id}
            className="w-56 shrink-0 snap-start sm:w-60"
          >
            <ListingCard listing={listing} />
          </div>
        ))}
      </div>
    </section>
  );
}
