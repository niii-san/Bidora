"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { ListingQuestion, OrderMessage } from "@/lib/types";

// ---- order threads ----

export async function fetchOrderMessagesAction(
  orderId: string,
): Promise<OrderMessage[]> {
  const res = await apiFetch<{ messages: OrderMessage[] }>(
    `/orders/${orderId}/messages`,
  );
  return res.data?.messages ?? [];
}

export async function sendOrderMessageAction(
  orderId: string,
  body: string,
): Promise<{ message?: OrderMessage; error?: string }> {
  const res = await apiFetch<{ message: OrderMessage }>(
    `/orders/${orderId}/messages`,
    { method: "POST", body: { body } },
  );
  if (!res.ok) return { error: res.message };
  return { message: res.data?.message };
}

// ---- listing Q&A ----

export async function fetchListingQuestionsAction(
  listingId: string,
): Promise<ListingQuestion[]> {
  const res = await apiFetch<{ questions: ListingQuestion[] }>(
    `/listings/${listingId}/questions`,
  );
  return res.data?.questions ?? [];
}

export async function askQuestionAction(
  listingId: string,
  question: string,
): Promise<{ question?: ListingQuestion; error?: string }> {
  const res = await apiFetch<{ question: ListingQuestion }>(
    `/listings/${listingId}/questions`,
    { method: "POST", body: { question } },
  );
  if (!res.ok) return { error: res.message };
  revalidatePath(`/listings/${listingId}`);
  return { question: res.data?.question };
}

export async function answerQuestionAction(
  questionId: string,
  listingId: string,
  answer: string,
): Promise<{ question?: ListingQuestion; error?: string }> {
  const res = await apiFetch<{ question: ListingQuestion }>(
    `/questions/${questionId}/answer`,
    { method: "POST", body: { answer } },
  );
  if (!res.ok) return { error: res.message };
  revalidatePath(`/listings/${listingId}`);
  return { question: res.data?.question };
}
