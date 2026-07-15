"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";

// Thin wrappers over the staff API. Each returns an error message or null
// so client components can surface failures inline.

export async function approveVerificationAction(
  id: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/seller-verifications/${id}/approve`, {
    method: "POST",
  });
  revalidatePath("/admin/verifications");
  return res.ok ? null : res.message;
}

export async function rejectVerificationAction(
  id: string,
  reason: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/seller-verifications/${id}/reject`, {
    method: "POST",
    body: { reason },
  });
  revalidatePath("/admin/verifications");
  return res.ok ? null : res.message;
}

export async function approveListingModerationAction(
  id: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/listings/${id}/approve`, {
    method: "POST",
  });
  revalidatePath("/admin/listings");
  return res.ok ? null : res.message;
}

export async function rejectListingModerationAction(
  id: string,
  reason: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/listings/${id}/reject`, {
    method: "POST",
    body: { reason },
  });
  revalidatePath("/admin/listings");
  return res.ok ? null : res.message;
}

export async function suspendUserAction(
  id: string,
  reason: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/users/${id}/suspend`, {
    method: "POST",
    body: { reason: reason || undefined },
  });
  revalidatePath("/admin/users");
  return res.ok ? null : res.message;
}

export async function unsuspendUserAction(id: string): Promise<string | null> {
  const res = await apiFetch(`/admin/users/${id}/unsuspend`, {
    method: "POST",
  });
  revalidatePath("/admin/users");
  return res.ok ? null : res.message;
}

export async function changeUserRoleAction(
  id: string,
  role: "user" | "moderator" | "admin",
): Promise<string | null> {
  const res = await apiFetch(`/admin/users/${id}/role`, {
    method: "POST",
    body: { role },
  });
  revalidatePath("/admin/users");
  return res.ok ? null : res.message;
}

export async function removeListingAction(
  id: string,
  reason: string,
): Promise<string | null> {
  const res = await apiFetch(`/admin/listings/${id}/remove`, {
    method: "POST",
    body: { reason },
  });
  revalidatePath("/admin/listings");
  return res.ok ? null : res.message;
}

export async function createCategoryAction(
  name: string,
  parentId: string | null
): Promise<string | null> {
  const res = await apiFetch("/admin/categories", {
    method: "POST",
    body: { name, parentId },
  });
  revalidatePath("/admin/categories");
  return res.ok ? null : res.message;
}

export async function renameCategoryAction(
  id: string,
  name: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/categories/${id}`, {
    method: "PATCH",
    body: { name },
  });
  revalidatePath("/admin/categories");
  return res.ok ? null : res.message;
}

export async function setCategoryActiveAction(
  id: string,
  isActive: boolean
): Promise<string | null> {
  const res = await apiFetch(`/admin/categories/${id}`, {
    method: "PATCH",
    body: { isActive },
  });
  revalidatePath("/admin/categories");
  return res.ok ? null : res.message;
}

export async function deleteCategoryAction(
  id: string
): Promise<string | null> {
  const res = await apiFetch(`/admin/categories/${id}`, {
    method: "DELETE",
  });
  revalidatePath("/admin/categories");
  return res.ok ? null : res.message;
}

export async function updatePlatformSettingsAction(settings: {
  preModerationEnabled: boolean;
  platformFeePercent: number;
  defaultAntiSnipeWindowSecs: number | null;
  defaultAntiSnipeExtensionSecs: number | null;
}): Promise<string | null> {
  const res = await apiFetch("/admin/settings", {
    method: "PATCH",
    body: settings,
  });
  revalidatePath("/admin/platform");
  return res.ok ? null : res.message;
}

export async function saveBidTiersAction(
  tiers: { upToAmount: number | null; increment: number }[]
): Promise<string | null> {
  const res = await apiFetch("/admin/bid-increments", {
    method: "PUT",
    body: { tiers },
  });
  revalidatePath("/admin/platform");
  return res.ok ? null : res.message;
}
