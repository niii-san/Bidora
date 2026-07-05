"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiFetch, ApiErrorDetail } from "@/lib/api";
import { FormState } from "@/lib/form-state";
import { Listing } from "@/lib/types";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function toFieldErrors(errors: ApiErrorDetail[]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const error of errors) {
    if (error.field && !fieldErrors[error.field]) {
      fieldErrors[error.field] = error.message;
    }
  }
  return fieldErrors;
}

function failure(
  res: { message: string; errors: ApiErrorDetail[]; status?: number },
  values: Record<string, string>
): FormState {
  if (res.status === 401) {
    return {
      formError:
        "Your session has expired — sign in again in another tab, then submit once more. Your entries are preserved here.",
      fieldErrors: {},
      values,
    };
  }
  const fieldErrors = toFieldErrors(res.errors);
  return {
    formError: Object.keys(fieldErrors).length > 0 ? undefined : res.message,
    fieldErrors,
    values,
  };
}

/** Reads the sell form into the API's listing body (only present fields). */
function parseListingForm(formData: FormData): {
  body: Record<string, unknown>;
  values: Record<string, string>;
  fieldErrors: Record<string, string>;
} {
  const read = (name: string) => String(formData.get(name) ?? "").trim();
  const values: Record<string, string> = {};
  const fieldErrors: Record<string, string> = {};

  for (const key of [
    "title",
    "description",
    "categoryId",
    "condition",
    "startingPrice",
    "reservePrice",
    "buyNowPrice",
    "durationHours",
    "scheduleMode",
    "scheduledStartAt",
    "antiSnipe",
    "antiSnipeWindowSecs",
    "antiSnipeExtensionSecs",
    "location",
    "shippingMethod",
    "shippingPayer",
    "shippingCost",
  ]) {
    values[key] = read(key);
  }

  const intOrNull = (raw: string, field: string): number | null => {
    if (!raw) return null;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0) {
      fieldErrors[field] = "Enter a whole number";
      return null;
    }
    return value;
  };

  const body: Record<string, unknown> = {
    title: values.title,
    description: values.description || null,
    categoryId: values.categoryId || null,
    condition: values.condition || null,
    startingPrice: intOrNull(values.startingPrice, "startingPrice"),
    reservePrice: intOrNull(values.reservePrice, "reservePrice"),
    buyNowPrice: intOrNull(values.buyNowPrice, "buyNowPrice"),
    durationHours: intOrNull(values.durationHours, "durationHours"),
    location: values.location || null,
    shippingMethod: values.shippingMethod || null,
    shippingPayer:
      values.shippingMethod === "pickup"
        ? null
        : values.shippingPayer || null,
    shippingCost:
      values.shippingMethod === "pickup"
        ? null
        : intOrNull(values.shippingCost, "shippingCost"),
  };

  if (values.scheduleMode === "later" && values.scheduledStartAt) {
    const date = new Date(values.scheduledStartAt);
    if (Number.isNaN(date.getTime())) {
      fieldErrors.scheduledStartAt = "Enter a valid date and time";
    } else {
      body.scheduledStartAt = date.toISOString();
    }
  } else {
    body.scheduledStartAt = null;
  }

  if (values.antiSnipe === "on") {
    body.antiSnipeWindowSecs = intOrNull(
      values.antiSnipeWindowSecs || "120",
      "antiSnipeWindowSecs"
    );
    body.antiSnipeExtensionSecs = intOrNull(
      values.antiSnipeExtensionSecs || "120",
      "antiSnipeExtensionSecs"
    );
  } else {
    body.antiSnipeWindowSecs = null;
    body.antiSnipeExtensionSecs = null;
  }

  return { body, values, fieldErrors };
}

export async function createListingAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const { body, values, fieldErrors } = parseListingForm(formData);
  if (!values.title) fieldErrors.title = "A title is required";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const res = await apiFetch<{ listing: Listing }>("/listings", {
    method: "POST",
    body,
  });
  if (!res.ok || !res.data?.listing) return failure(res, values);

  redirect(`/sell/${res.data.listing.id}/edit`);
}

export async function updateListingAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const listingId = String(formData.get("listingId") ?? "");
  const { body, values, fieldErrors } = parseListingForm(formData);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const res = await apiFetch(`/listings/${listingId}`, {
    method: "PATCH",
    body,
  });
  if (!res.ok) return failure(res, values);

  revalidatePath(`/sell/${listingId}/edit`);
  return { success: "Changes saved", fieldErrors: {}, values };
}

/** Safe-fields-only edit for auctions that already have bids. */
export async function updateDescriptionAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const listingId = String(formData.get("listingId") ?? "");
  const description = String(formData.get("description") ?? "").trim();

  const res = await apiFetch(`/listings/${listingId}`, {
    method: "PATCH",
    body: { description: description || null },
  });
  if (!res.ok) return failure(res, { description });

  revalidatePath(`/sell/${listingId}/edit`);
  return { success: "Description saved", fieldErrors: {}, values: {} };
}

export async function addListingImagesAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const listingId = String(formData.get("listingId") ?? "");
  const files = formData
    .getAll("images")
    .filter((f): f is File => f instanceof File && f.size > 0);

  if (files.length === 0) {
    return { formError: "Choose at least one image", fieldErrors: {}, values: {} };
  }
  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return {
        formError: "Only JPEG, PNG or WebP images are allowed",
        fieldErrors: {},
        values: {},
      };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return {
        formError: "Each image must be 10 MB or smaller",
        fieldErrors: {},
        values: {},
      };
    }
  }

  const body = new FormData();
  for (const file of files) body.append("images", file);

  const res = await apiFetch(`/listings/${listingId}/images`, {
    method: "POST",
    body,
  });
  if (!res.ok) return failure(res, {});

  revalidatePath(`/sell/${listingId}/edit`);
  return { success: "Photos added", fieldErrors: {}, values: {} };
}

export async function deleteListingImageAction(
  listingId: string,
  imageId: string
): Promise<string | null> {
  const res = await apiFetch(`/listings/${listingId}/images/${imageId}`, {
    method: "DELETE",
  });
  revalidatePath(`/sell/${listingId}/edit`);
  return res.ok ? null : res.message;
}

export async function reorderListingImagesAction(
  listingId: string,
  imageIds: string[]
): Promise<string | null> {
  const res = await apiFetch(`/listings/${listingId}/images/order`, {
    method: "PATCH",
    body: { imageIds },
  });
  revalidatePath(`/sell/${listingId}/edit`);
  return res.ok ? null : res.message;
}

export async function publishListingAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const listingId = String(formData.get("listingId") ?? "");
  const res = await apiFetch<{ listing: Listing }>(
    `/listings/${listingId}/publish`,
    { method: "POST" }
  );
  if (!res.ok) return failure(res, {});

  revalidatePath(`/sell/${listingId}/edit`);
  revalidatePath("/my-listings");
  return {
    success: res.message,
    fieldErrors: {},
    values: {},
  };
}

export async function cancelListingAction(listingId: string): Promise<void> {
  await apiFetch(`/listings/${listingId}/cancel`, { method: "POST" });
  revalidatePath(`/sell/${listingId}/edit`);
  revalidatePath("/my-listings");
}

export async function deleteListingAction(listingId: string): Promise<void> {
  const res = await apiFetch(`/listings/${listingId}`, { method: "DELETE" });
  if (res.ok) {
    revalidatePath("/my-listings");
    redirect("/my-listings");
  }
}
