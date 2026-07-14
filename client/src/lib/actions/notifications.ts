"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiPagination } from "@/lib/api";
import {
  AppNotification,
  NotificationPreferences,
  NotificationType,
} from "@/lib/types";

export interface NotificationsPage {
  notifications: AppNotification[];
  unread: number;
  pagination?: ApiPagination;
}

/** The signed-in user's notifications, newest first. */
export async function fetchNotificationsAction(
  page = 1,
  unreadOnly = false,
): Promise<NotificationsPage> {
  const res = await apiFetch<{
    notifications: AppNotification[];
    unread: number;
  }>(`/notifications?page=${page}${unreadOnly ? "&unread=1" : ""}`);

  return {
    notifications: res.data?.notifications ?? [],
    unread: res.data?.unread ?? 0,
    pagination: res.pagination,
  };
}

export async function markNotificationReadAction(id: string): Promise<boolean> {
  const res = await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
  return res.ok;
}

export async function markAllNotificationsReadAction(): Promise<boolean> {
  const res = await apiFetch(`/notifications/read-all`, { method: "POST" });
  return res.ok;
}

export interface NotificationPreferencesResult {
  preferences: NotificationPreferences;
  mutableTypes: NotificationType[];
}

export async function fetchNotificationPreferencesAction(): Promise<NotificationPreferencesResult | null> {
  const res = await apiFetch<NotificationPreferencesResult>(
    `/notifications/preferences`,
  );
  return res.ok ? (res.data ?? null) : null;
}

/** Saves preferences; returns null on success or an error message. */
export async function updateNotificationPreferencesAction(
  prefs: NotificationPreferences,
): Promise<string | null> {
  const res = await apiFetch(`/notifications/preferences`, {
    method: "PUT",
    body: prefs,
  });
  if (res.ok) revalidatePath("/settings");
  return res.ok ? null : res.message;
}
