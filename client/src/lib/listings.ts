import "server-only";
import { apiFetch, ApiPagination } from "./api";
import {
  BidContext,
  CategoryNode,
  LeaderboardEntry,
  Listing,
  WatchState,
} from "./types";

export interface BrowseParams {
  q?: string;
  category?: string;
  condition?: string;
  status?: string;
  location?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  page?: string;
}

export interface HomepageRails {
  endingSoon: Listing[];
  trending: Listing[];
  newest: Listing[];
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

export async function getBidders(id: string): Promise<{
  bidders: LeaderboardEntry[];
  context: BidContext | null;
}> {
  const res = await apiFetch<{
    bidders: LeaderboardEntry[];
    context: BidContext;
  }>(`/listings/${id}/bids`);
  return {
    bidders: res.ok ? (res.data?.bidders ?? []) : [],
    context: res.ok ? (res.data?.context ?? null) : null,
  };
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  const res = await apiFetch<{ categories: CategoryNode[] }>("/categories");
  return res.ok ? (res.data?.categories ?? []) : [];
}

export async function getHomepageRails(): Promise<HomepageRails> {
  const res = await apiFetch<HomepageRails>("/listings/rails");
  return {
    endingSoon: res.ok ? (res.data?.endingSoon ?? []) : [],
    trending: res.ok ? (res.data?.trending ?? []) : [],
    newest: res.ok ? (res.data?.newest ?? []) : [],
  };
}

export async function getSimilarListings(id: string): Promise<Listing[]> {
  const res = await apiFetch<{ listings: Listing[] }>(
    `/listings/${id}/similar`,
  );
  return res.ok ? (res.data?.listings ?? []) : [];
}

export async function getWatchState(id: string): Promise<WatchState> {
  const res = await apiFetch<WatchState>(`/listings/${id}/watch`);
  return {
    watched: res.ok ? (res.data?.watched ?? false) : false,
    watcherCount: res.ok ? (res.data?.watcherCount ?? 0) : 0,
  };
}

export async function getWatchlist(params: { page?: string }): Promise<{
  listings: Listing[];
  pagination: ApiPagination | null;
}> {
  const query = params.page && params.page !== "1" ? `?page=${params.page}` : "";
  const res = await apiFetch<{ listings: Listing[] }>(`/watchlist${query}`);
  return {
    listings: res.ok ? (res.data?.listings ?? []) : [],
    pagination: res.pagination ?? null,
  };
}
