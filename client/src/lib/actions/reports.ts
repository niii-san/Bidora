"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiPagination } from "@/lib/api";
import { Report, ReportReason, ReportStatus, ReportTargetType } from "@/lib/types";

export async function submitReportAction(
  targetType: ReportTargetType,
  targetId: string,
  reason: ReportReason,
  details: string,
): Promise<string | null> {
  const res = await apiFetch(`/reports`, {
    method: "POST",
    body: { targetType, targetId, reason, details },
  });
  return res.ok ? null : res.message;
}

export async function fetchReportsAction(
  status: ReportStatus | "all",
  page = 1,
): Promise<{ reports: Report[]; pagination?: ApiPagination }> {
  const query = status === "all" ? "" : `&status=${status}`;
  const res = await apiFetch<{ reports: Report[] }>(
    `/admin/reports?page=${page}${query}`,
  );
  return { reports: res.data?.reports ?? [], pagination: res.pagination };
}

export async function resolveReportAction(
  id: string,
  decision: "resolved" | "dismissed",
  note: string,
): Promise<string | null> {
  const res = await apiFetch(`/admin/reports/${id}/resolve`, {
    method: "POST",
    body: { decision, note },
  });
  if (res.ok) revalidatePath("/admin/reports");
  return res.ok ? null : res.message;
}
