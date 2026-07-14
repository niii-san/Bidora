"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiPagination } from "@/lib/api";
import { BidFlag } from "@/lib/types";

export async function fetchBidFlagsAction(
  status: "open" | "reviewed" | "all",
  page = 1,
): Promise<{ flags: BidFlag[]; pagination?: ApiPagination }> {
  const query = status === "all" ? "" : `&status=${status}`;
  const res = await apiFetch<{ flags: BidFlag[] }>(
    `/admin/bid-flags?page=${page}${query}`,
  );
  return { flags: res.data?.flags ?? [], pagination: res.pagination };
}

export async function reviewBidFlagAction(id: string): Promise<string | null> {
  const res = await apiFetch(`/admin/bid-flags/${id}/review`, {
    method: "POST",
  });
  if (res.ok) revalidatePath("/admin/bid-flags");
  return res.ok ? null : res.message;
}
