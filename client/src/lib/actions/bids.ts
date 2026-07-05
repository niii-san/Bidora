"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { FormState } from "@/lib/form-state";
import { BidContext } from "@/lib/types";

/** Places a max bid (bound to the listing id). The API re-validates
 * everything against live auction state. */
export async function placeBidAction(
  listingId: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const raw = String(formData.get("maxAmount") ?? "").trim();
  const values = { maxAmount: raw };
  const maxAmount = Number(raw);
  if (!raw || !Number.isInteger(maxAmount) || maxAmount < 1) {
    return {
      fieldErrors: { maxAmount: "Enter your maximum bid in whole rupees" },
      values,
    };
  }

  const res = await apiFetch<{ context: BidContext }>(
    `/listings/${listingId}/bids`,
    { method: "POST", body: { maxAmount } }
  );

  if (!res.ok) {
    const fieldError = res.errors.find((e) => e.field === "maxAmount");
    return {
      formError: fieldError ? undefined : res.message,
      fieldErrors: fieldError ? { maxAmount: fieldError.message } : {},
      values,
    };
  }

  revalidatePath(`/listings/${listingId}`);
  return { success: res.message, fieldErrors: {}, values: {} };
}

/** Admin-only: void a bid and replay the auction without it. */
export async function retractBidAction(
  listingId: string,
  bidId: string,
  reason: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/bids/${bidId}/retract`, {
    method: "POST",
    body: { reason },
  });
  revalidatePath(`/admin/listings/${listingId}/bids`);
  revalidatePath(`/listings/${listingId}`);
  return res.ok ? null : res.message;
}
