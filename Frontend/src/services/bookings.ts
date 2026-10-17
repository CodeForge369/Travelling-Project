import type { Booking } from "../types/travel";

const STORAGE_KEY = "nepalyatra_bookings";

function readAll(): Booking[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Booking[]) : [];
  } catch {
    return [];
  }
}

function writeAll(bookings: Booking[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

export function getBookingsForUser(userId: string): Booking[] {
  return readAll()
    .filter((b) => b.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createBooking(booking: Omit<Booking, "id" | "createdAt" | "status">): Booking {
  const newBooking: Booking = {
    ...booking,
    id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    status: "pending",
  };
  const all = readAll();
  all.push(newBooking);
  writeAll(all);
  return newBooking;
}

export function cancelBooking(bookingId: string): void {
  const all = readAll();
  const updated = all.map((b) => (b.id === bookingId ? { ...b, status: "cancelled" as const } : b));
  writeAll(updated);
}
