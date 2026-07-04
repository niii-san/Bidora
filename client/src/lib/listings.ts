import "server-only";
import { apiFetch, ApiPagination } from "./api";
import { CategoryNode, Listing } from "./types";

export interface BrowseParams {
  q?: string;
  category?: string;
  condition?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: string;
}

export async function getListings(params: BrowseParams): Promise<{
  listings: Listing[];
  pagination: ApiPagination | null;
}> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  const res = await apiFetch<{ listings: Listing[] }>(
    `/listings${query ? `?${query}` : ""}`
  );
  return {
    listings: res.ok ? (res.data?.listings ?? []) : [],
    pagination: res.pagination ?? null,
  };
}

export async function getListing(id: string): Promise<Listing | null> {
  const res = await apiFetch<{ listing: Listing }>(`/listings/${id}`);
  return res.ok ? (res.data?.listing ?? null) : null;
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  const res = await apiFetch<{ categories: CategoryNode[] }>("/categories");
  return res.ok ? (res.data?.categories ?? []) : [];
}
