"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { WatchState } from "@/lib/types";

/** Adds or removes a listing from the signed-in user's watchlist. */
export async function setWatchAction(
  listingId: string,
  watch: boolean,
): Promise<{ ok: boolean; watcherCount: number | null; message?: string }> {
  const res = await apiFetch<WatchState>(`/listings/${listingId}/watch`, {
    method: watch ? "POST" : "DELETE",
  });

  if (res.ok) {
    revalidatePath("/watchlist");
  }

  return {
    ok: res.ok,
    watcherCount: res.data?.watcherCount ?? null,
    message: res.ok ? undefined : res.message,
  };
}
