"use server";

import { apiFetch } from "@/lib/api";
import { AdminAnalytics, SellerAnalytics } from "@/lib/types";

export async function fetchSellerAnalyticsAction(): Promise<SellerAnalytics | null> {
  const res = await apiFetch<{ analytics: SellerAnalytics }>(
    `/analytics/seller`,
  );
  return res.ok ? (res.data?.analytics ?? null) : null;
}

export async function fetchAdminAnalyticsAction(): Promise<AdminAnalytics | null> {
  const res = await apiFetch<{ analytics: AdminAnalytics }>(
    `/admin/analytics`,
  );
  return res.ok ? (res.data?.analytics ?? null) : null;
}
