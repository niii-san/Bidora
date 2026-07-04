"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiErrorDetail } from "@/lib/api";
import { FormState } from "@/lib/form-state";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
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

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const values = { fullName, bio, location };

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 1) fieldErrors.fullName = "Full name is required";
  if (fullName.length > 32)
    fieldErrors.fullName = "Full name must be 32 characters or less";
  if (bio.length > 500) fieldErrors.bio = "Bio must be 500 characters or less";
  if (location.length > 120)
    fieldErrors.location = "Location must be 120 characters or less";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const res = await apiFetch("/users/me", {
    method: "PATCH",
    body: { fullName, bio: bio || null, location: location || null },
  });

  if (!res.ok) {
    const apiFieldErrors = toFieldErrors(res.errors);
    return {
      formError:
        Object.keys(apiFieldErrors).length > 0 ? undefined : res.message,
      fieldErrors: apiFieldErrors,
      values,
    };
  }

  revalidatePath("/settings");
  return { success: "Profile updated", fieldErrors: {}, values };
}

export async function updateAvatarAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const file = formData.get("avatar");

  if (!(file instanceof File) || file.size === 0) {
    return {
      formError: "Choose an image first",
      fieldErrors: {},
      values: {},
    };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      formError: "Only JPEG, PNG or WebP images are allowed",
      fieldErrors: {},
      values: {},
    };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return {
      formError: "Avatar image must be 5 MB or smaller",
      fieldErrors: {},
      values: {},
    };
  }

  const body = new FormData();
  body.set("avatar", file);

  const res = await apiFetch("/users/me/avatar", { method: "PUT", body });
  if (!res.ok) {
    return { formError: res.message, fieldErrors: {}, values: {} };
  }

  revalidatePath("/settings");
  return { success: "Avatar updated", fieldErrors: {}, values: {} };
}
