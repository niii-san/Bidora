"use server";

import { apiFetch } from "@/lib/api";

/**
 * Mints a short-lived WebSocket ticket for the current session. Runs
 * server-side so the httpOnly auth cookie never leaves the Next origin;
 * the browser hands the returned ticket to the socket handshake. Returns
 * null for anonymous visitors (who still connect, just without a ticket).
 */
export async function getRealtimeTicketAction(): Promise<string | null> {
  const res = await apiFetch<{ ticket: string }>("/realtime/ticket", {
    method: "POST",
  });
  return res.ok ? (res.data?.ticket ?? null) : null;
}
