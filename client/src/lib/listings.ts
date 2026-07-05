import "server-only";
import { apiFetch, ApiPagination } from "./api";
import { Bid, BidContext, CategoryNode, Listing } from "./types";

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

export async function getBids(
  id: string,
  page = 1
): Promise<{
  bids: Bid[];
  context: BidContext | null;
  pagination: ApiPagination | null;
}> {
  const res = await apiFetch<{ bids: Bid[]; context: BidContext }>(
    `/listings/${id}/bids?page=${page}&limit=20`
  );
  return {
    bids: res.ok ? (res.data?.bids ?? []) : [],
    context: res.ok ? (res.data?.context ?? null) : null,
    pagination: res.pagination ?? null,
  };
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  const res = await apiFetch<{ categories: CategoryNode[] }>("/categories");
  return res.ok ? (res.data?.categories ?? []) : [];
}
