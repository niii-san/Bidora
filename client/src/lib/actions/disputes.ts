"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiPagination } from "@/lib/api";
import { Dispute, DisputeReason, DisputeStatus } from "@/lib/types";

export async function fetchOrderDisputeAction(
  orderId: string,
): Promise<Dispute | null> {
  const res = await apiFetch<{ dispute: Dispute | null }>(
    `/orders/${orderId}/dispute`,
  );
  return res.ok ? (res.data?.dispute ?? null) : null;
}

export async function openDisputeAction(
  orderId: string,
  reason: DisputeReason,
  details: string,
): Promise<string | null> {
  const res = await apiFetch(`/orders/${orderId}/disputes`, {
    method: "POST",
    body: { reason, details },
  });
  if (res.ok) revalidatePath(`/orders/${orderId}`);
  return res.ok ? null : res.message;
}

export async function fetchDisputesAction(
  status: DisputeStatus | "all",
  page = 1,
): Promise<{ disputes: Dispute[]; pagination?: ApiPagination }> {
  const query = status === "all" ? "" : `&status=${status}`;
  const res = await apiFetch<{ disputes: Dispute[] }>(
    `/admin/disputes?page=${page}${query}`,
  );
  return { disputes: res.data?.disputes ?? [], pagination: res.pagination };
}

export async function updateDisputeAction(
  id: string,
  status: "under_review" | "resolved" | "rejected",
  note: string,
): Promise<string | null> {
  const res = await apiFetch(`/admin/disputes/${id}`, {
    method: "POST",
    body: { status, note },
  });
  if (res.ok) revalidatePath("/admin/disputes");
  return res.ok ? null : res.message;
}
