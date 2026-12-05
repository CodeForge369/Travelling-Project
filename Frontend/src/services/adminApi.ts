const BASE_URL = "http://127.0.0.1:8000";
const TOKEN_KEY = "ghumgham_token";

export class AdminApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
  }
}

/** Fired after a booking status changes, so the sidebar/header badges refresh straight away. */
export const BOOKINGS_CHANGED_EVENT = "admin:bookings-changed";

export function hasToken(): boolean {
  return Boolean(localStorage.getItem(TOKEN_KEY));
}

/** Turns the backend's error detail into one readable sentence. Invalid input arrives as a list of problems. */
function formatDetail(detail: unknown): string {
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { loc?: unknown[]; msg?: string };
    const field = Array.isArray(first.loc) ? first.loc.filter((p) => p !== "body" && typeof p === "string").join(" › ") : "";
    const msg = (first.msg ?? "Invalid value").replace(/^Value error, /, "");
    return field ? `${field}: ${msg}` : msg;
  }
  return "Request failed";
}

/** Calls the FastAPI backend with the logged-in user's token. Throws AdminApiError on 401/403/etc. */
export async function adminFetch<T>(path: string, init: Omit<RequestInit, "headers"> = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new AdminApiError(res.status, formatDetail((data as { detail?: unknown }).detail));
  }
  return data as T;
}

/* ---- Response shapes ---- */

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "completed";

export interface DashboardBooking {
  id: string;
  packageId: string;
  packageTitle: string;
  fullName: string;
  email: string;
  travelers: number;
  totalPriceNPR: number;
  status: BookingStatus;
  startDate: string;
  createdAt: string | null;
}

export interface DashboardData {
  totals: {
    users: number;
    destinations: number;
    packages: number;
    bookings: number;
    pendingBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    completedBookings: number;
  };
  recentBookings: DashboardBooking[];
}
