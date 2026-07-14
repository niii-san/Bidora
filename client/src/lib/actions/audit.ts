"use server";

import { apiFetch, ApiPagination } from "@/lib/api";
import { AuditLog } from "@/lib/types";

export async function fetchAuditLogsAction(
  action: string,
  page = 1,
): Promise<{ logs: AuditLog[]; pagination?: ApiPagination }> {
  const query = action && action !== "all" ? `&action=${action}` : "";
  const res = await apiFetch<{ logs: AuditLog[] }>(
    `/admin/audit-logs?page=${page}${query}`,
  );
  return { logs: res.data?.logs ?? [], pagination: res.pagination };
}
