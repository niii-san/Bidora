"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";

/** Admin-only: credit (positive) or debit (negative) a user's wallet. */
export async function adjustBalanceAction(
  userId: string,
  amount: number,
  reason: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/users/${userId}/balance`, {
    method: "POST",
    body: { amount, reason },
  });
  revalidatePath("/admin/users");
  return res.ok ? null : res.message;
}

/** Admin-only: pay the escrow out to the seller (item delivered). */
export async function releaseEscrowAction(id: string): Promise<string | null> {
  const res = await apiFetch(`/admin/escrows/${id}/release`, {
    method: "POST",
  });
  revalidatePath("/admin/escrows");
  return res.ok ? null : res.message;
}

/** Admin-only: refund the escrow to the buyer (sale fell through). */
export async function refundEscrowAction(id: string): Promise<string | null> {
  const res = await apiFetch(`/admin/escrows/${id}/refund`, {
    method: "POST",
  });
  revalidatePath("/admin/escrows");
  return res.ok ? null : res.message;
}
