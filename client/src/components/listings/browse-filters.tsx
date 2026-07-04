import { Search } from "lucide-react";
import { CategoryNode } from "@/lib/types";
import { BrowseParams } from "@/lib/listings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const CONDITIONS = [
  ["", "Any condition"],
  ["new", "New"],
  ["like_new", "Like new"],
  ["used_good", "Used – good"],
  ["used_fair", "Used – fair"],
  ["for_parts", "For parts"],
] as const;

const SORTS = [
  ["newest", "Newest"],
  ["ending_soon", "Ending soon"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
] as const;

function flattenCategories(
  nodes: CategoryNode[],
  depth = 0
): { slug: string; label: string }[] {
  return nodes.flatMap((node) => [
    { slug: node.slug, label: `${"  ".repeat(depth)}${node.name}` },
    ...flattenCategories(node.children, depth + 1),
  ]);
}

/**
 * Plain GET form — filters work without client JS and stay shareable URLs.
 * Native selects keep it simple; values round-trip via searchParams.
 */
export function BrowseFilters({
  categories,
  params,
}: {
  categories: CategoryNode[];
  params: BrowseParams;
}) {
  const categoryOptions = flattenCategories(categories);
  const selectClass =
    "border-input h-9 rounded-md border bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

  return (
    <form
      method="GET"
      action="/listings"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto_auto]"
    >
      <div className="relative">
        <Search
          className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          name="q"
          placeholder="Search listings…"
          defaultValue={params.q ?? ""}
          className="h-9 pl-8"
        />
      </div>

      <select
        name="category"
        defaultValue={params.category ?? ""}
        className={selectClass}
        aria-label="Category"
      >
        <option value="">All categories</option>
        {categoryOptions.map((option) => (
          <option key={option.slug} value={option.slug}>
            {option.label}
          </option>
        ))}
      </select>

      <select
        name="condition"
        defaultValue={params.condition ?? ""}
        className={selectClass}
        aria-label="Condition"
      >
        {CONDITIONS.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <Input
        type="number"
        name="minPrice"
        placeholder="Min Rs"
        defaultValue={params.minPrice ?? ""}
        className="h-9 w-full lg:w-28"
        min={0}
      />
      <Input
        type="number"
        name="maxPrice"
        placeholder="Max Rs"
        defaultValue={params.maxPrice ?? ""}
        className="h-9 w-full lg:w-28"
        min={0}
      />

      <div className="flex gap-2">
        <select
          name="sort"
          defaultValue={params.sort ?? "newest"}
          className={selectClass}
          aria-label="Sort"
        >
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Button type="submit" size="sm" className="h-9">
          Apply
        </Button>
      </div>
    </form>
  );
}
