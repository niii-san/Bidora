"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiPagination } from "@/lib/api";
import { RatingSummary, Review } from "@/lib/types";

export async function fetchOrderReviewsAction(
  orderId: string,
): Promise<{ reviews: Review[]; mine: Review | null }> {
  const res = await apiFetch<{ reviews: Review[]; mine: Review | null }>(
    `/orders/${orderId}/reviews`,
  );
  return {
    reviews: res.data?.reviews ?? [],
    mine: res.data?.mine ?? null,
  };
}

export async function submitReviewAction(
  orderId: string,
  rating: number,
  comment: string,
): Promise<{ review?: Review; error?: string }> {
  const res = await apiFetch<{ review: Review }>(
    `/orders/${orderId}/reviews`,
    { method: "POST", body: { rating, comment } },
  );
  if (!res.ok) return { error: res.message };
  revalidatePath(`/orders/${orderId}`);
  return { review: res.data?.review };
}

export async function fetchUserReviewsAction(
  userId: string,
  page = 1,
): Promise<{
  reviews: Review[];
  summary: RatingSummary;
  pagination?: ApiPagination;
}> {
  const res = await apiFetch<{ reviews: Review[]; summary: RatingSummary }>(
    `/users/${userId}/reviews?page=${page}`,
  );
  return {
    reviews: res.data?.reviews ?? [],
    summary: res.data?.summary ?? { average: 0, count: 0 },
    pagination: res.pagination,
  };
}
