"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiPagination } from "@/lib/api";
import { Order } from "@/lib/types";

export async function fetchOrdersAction(
  page = 1,
): Promise<{ orders: Order[]; pagination?: ApiPagination }> {
  const res = await apiFetch<{ orders: Order[] }>(`/orders?page=${page}`);
  return { orders: res.data?.orders ?? [], pagination: res.pagination };
}

export async function fetchOrderAction(id: string): Promise<Order | null> {
  const res = await apiFetch<{ order: Order }>(`/orders/${id}`);
  return res.ok ? (res.data?.order ?? null) : null;
}

/** Seller: mark the item shipped, with optional carrier/tracking text. */
export async function shipOrderAction(
  id: string,
  trackingInfo: string,
): Promise<string | null> {
  const res = await apiFetch(`/orders/${id}/ship`, {
    method: "POST",
    body: { trackingInfo },
  });
  if (res.ok) revalidatePath(`/orders/${id}`);
  return res.ok ? null : res.message;
}

/** Buyer: confirm the item arrived. */
export async function deliverOrderAction(id: string): Promise<string | null> {
  const res = await apiFetch(`/orders/${id}/deliver`, { method: "POST" });
  if (res.ok) revalidatePath(`/orders/${id}`);
  return res.ok ? null : res.message;
}
