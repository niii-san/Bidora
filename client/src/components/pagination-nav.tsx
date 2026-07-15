import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import type { Pagination as PaginationMeta } from "@/lib/types";

/** First/last plus a window around the current page, gaps elided. */
function pageWindow(page: number, totalPages: number): (number | "gap")[] {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  let prev = 0;
  for (const p of pages) {
    if (p - prev > 1) out.push("gap");
    out.push(p);
    prev = p;
  }
  return out;
}

/** Standard pager for server-rendered lists — hidden for single pages. */
export function PaginationNav({
  pagination,
  makeHref,
}: {
  pagination: PaginationMeta | null | undefined;
  makeHref: (page: number) => string;
}) {
  if (!pagination || pagination.totalPages <= 1) return null;

  return (
    <Pagination>
      <PaginationContent>
        {pagination.hasPrev && (
          <PaginationItem>
            <PaginationPrevious href={makeHref(pagination.page - 1)} />
          </PaginationItem>
        )}
        {pageWindow(pagination.page, pagination.totalPages).map((p, i) =>
          p === "gap" ? (
            <PaginationItem key={`gap-${i}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>
              <PaginationLink
                href={makeHref(p)}
                isActive={p === pagination.page}
              >
                {p}
              </PaginationLink>
            </PaginationItem>
          )
        )}
        {pagination.hasNext && (
          <PaginationItem>
            <PaginationNext href={makeHref(pagination.page + 1)} />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  );
}
