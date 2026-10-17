import {
  createContext, useContext, useState,
  useCallback, useMemo, type ReactNode
} from "react";
import type { Booking } from "../types/travel";

const BASE_URL  = "http://127.0.0.1:8000";
const TOKEN_KEY = "ghumgham_token";

interface BookingContextValue {
  bookings: Booking[];
  loadBookings: (userId: string) => Promise<void>;
  addBooking: (
    data: Omit<Booking, "id" | "createdAt" | "status">
  ) => Promise<Booking>;
  cancelBooking: (bookingId: string) => Promise<void>;
}

const BookingContext = createContext<BookingContextValue | undefined>(
  undefined
);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>([]);

  // ── GET /bookings/user/{userId} ───────────────
  const loadBookings = useCallback(async (userId: string) => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(
        `${BASE_URL}/bookings/user/${userId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (res.ok) setBookings(data.bookings ?? []);
    } catch (err) {
      console.error("Failed to load bookings:", err);
    }
  }, []);

  // ── POST /bookings/ ───────────────────────────
  const addBooking = useCallback(
    async (data: Omit<Booking, "id" | "createdAt" | "status">) => {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`${BASE_URL}/bookings/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      const newBooking = await res.json();
      if (!res.ok)
        throw new Error(newBooking.detail || "Booking failed");

      // ✅ Update state instantly
      setBookings((prev) => [newBooking, ...prev]);
      return newBooking;
    },
    []
  );

  // ── PATCH /bookings/{id}/cancel ───────────────
  const cancelBooking = useCallback(async (bookingId: string) => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(
        `${BASE_URL}/bookings/${bookingId}/cancel`,
        {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        // ✅ Update state instantly
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? { ...b, status: "cancelled" as const }
              : b
          )
        );
      }
    } catch (err) {
      console.error("Failed to cancel:", err);
    }
  }, []);

  const value = useMemo(
    () => ({ bookings, loadBookings, addBooking, cancelBooking }),
    [bookings, loadBookings, addBooking, cancelBooking]
  );

  return (
    <BookingContext.Provider value={value}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingContext);
  if (!ctx)
    throw new Error("useBookings must be used within BookingProvider");
  return ctx;
}