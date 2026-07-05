"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { FormState } from "@/lib/form-state";

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const DOCUMENT_TYPES = [
  "citizenship",
  "passport",
  "driver_license",
  "national_id",
];

export async function submitVerificationAction(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const documentType = String(formData.get("documentType") ?? "");
  const file = formData.get("document");
  const values = { documentType };

  const fieldErrors: Record<string, string> = {};
  if (!DOCUMENT_TYPES.includes(documentType)) {
    fieldErrors.documentType = "Pick a document type";
  }
  if (!(file instanceof File) || file.size === 0) {
    fieldErrors.document = "Attach a photo of your document";
  } else if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    fieldErrors.document = "Only JPEG, PNG or WebP images are allowed";
  } else if (file.size > MAX_DOCUMENT_BYTES) {
    fieldErrors.document = "Document image must be 10 MB or smaller";
  }
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const body = new FormData();
  body.set("documentType", documentType);
  body.set("document", file as File);

  const res = await apiFetch("/seller-verification", {
    method: "POST",
    body,
  });
  if (!res.ok) {
    return { formError: res.message, fieldErrors: {}, values };
  }

  revalidatePath("/settings/verification");
  revalidatePath("/settings");
  return {
    success: "Verification submitted — a moderator will review it shortly",
    fieldErrors: {},
    values: {},
  };
}
