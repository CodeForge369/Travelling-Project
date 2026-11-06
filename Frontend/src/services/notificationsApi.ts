import type { NotificationList, UserNotification } from "../types/notification";

const BASE_URL = "http://127.0.0.1:8000";
const TOKEN_KEY = "ghumgham_token";

async function request<T>(path: string, method = "GET"): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { detail?: string }).detail || "Request failed");
  return data as T;
}

/** The logged-in customer's own notifications. */
export function getNotifications(): Promise<NotificationList> {
  return request<NotificationList>("/notifications");
}

export function markNotificationRead(id: string): Promise<UserNotification> {
  return request<UserNotification>(`/notifications/${id}/read`, "PATCH");
}

export function markAllNotificationsRead(): Promise<{ message: string }> {
  return request<{ message: string }>("/notifications/read-all", "POST");
}
