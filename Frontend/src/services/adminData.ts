/**
 * The ONLY file the admin screens import data from.
 *
 * USE_MOCK = true while the FastAPI backend for these screens is still being built.
 * Every function is async and simulates ~300ms of network latency so loading states are
 * exercised the same way they will be once the real API is wired up. Each function documents
 * the REAL endpoint it will call, and the real-API branch is stubbed with adminFetch so this
 * file only needs its mock branch replaced later — screens never change.
 */
import { adminFetch, BOOKINGS_CHANGED_EVENT } from "./adminApi";
import { seedBookings, seedDestinations, seedEnquiries, seedPackages, seedUsers } from "../data/adminMock";
import type {
  AdminBooking,
  AdminDestination,
  AdminPackage,
  AdminUser,
  AnalyticsData,
  BookingStatus,
  Enquiry,
  EnquiryStatus,
} from "../types/admin";

const USE_MOCK = true;

/**
 * Which admin sections already read the REAL backend. Everything else still runs on sample data.
 * Flip a flag to true as soon as that section's /admin/... endpoints exist.
 */
const LIVE = {
  bookings: true,
  users: false,
};

/** True while some admin screens still run on sample data (used to show a notice in the admin layout). */
export const IS_MOCK_DATA: boolean = USE_MOCK;

/** Whether customer accounts come from the real backend (controls the "View customer profile" button). */
export const USERS_LIVE: boolean = LIVE.users;

function delay<T>(value: T, ms = 300): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(value), ms));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** A booking exactly as the API sends it: empty fields arrive as null. */
type RawBooking = Omit<AdminBooking, "notes" | "cancelledAt" | "cancelReason"> & {
  notes?: string | null;
  cancelledAt?: string | null;
  cancelReason?: string | null;
};

function normalizeBooking(raw: RawBooking): AdminBooking {
  return {
    ...raw,
    notes: raw.notes ?? undefined,
    cancelledAt: raw.cancelledAt ?? undefined,
    cancelReason: raw.cancelReason ?? undefined,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/* ----------------------------------------------------------------------------------------- */
/* In-memory store — edits persist while the page/tab stays open, reset on full page reload.  */
/* ----------------------------------------------------------------------------------------- */

const store = {
  bookings: clone(seedBookings) as AdminBooking[],
  users: clone(seedUsers),
  destinations: clone(seedDestinations) as AdminDestination[],
  packages: clone(seedPackages) as AdminPackage[],
  enquiries: clone(seedEnquiries) as Enquiry[],
};

const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  cancelled: [],
  completed: [],
};

export function canTransitionBooking(current: BookingStatus, next: BookingStatus): boolean {
  return BOOKING_TRANSITIONS[current].includes(next);
}

function computeUsers(): AdminUser[] {
  return store.users.map((u) => ({
    ...u,
    bookingCount: store.bookings.filter((b) => b.userId === u.id).length,
  }));
}

/* ----------------------------------------------------------------------------------------- */
/* Bookings                                                                                    */
/* ----------------------------------------------------------------------------------------- */

export async function getBookings(): Promise<{ count: number; bookings: AdminBooking[] }> {
  // Real endpoint: GET /admin/bookings
  if (LIVE.bookings) {
    const data = await adminFetch<{ count: number; bookings: RawBooking[] }>("/admin/bookings");
    return { count: data.count, bookings: data.bookings.map(normalizeBooking) };
  }
  const bookings = clone(store.bookings).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return delay({ count: bookings.length, bookings });
}

export async function getBooking(id: string): Promise<AdminBooking> {
  // Real endpoint: GET /admin/bookings/{id}
  if (LIVE.bookings) {
    return normalizeBooking(await adminFetch<RawBooking>(`/admin/bookings/${id}`));
  }
  const found = store.bookings.find((b) => b.id === id);
  if (!found) throw new Error("Booking not found.");
  return delay(clone(found));
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus,
  reason?: string
): Promise<AdminBooking> {
  // Real endpoint: PATCH /admin/bookings/{id}/status  body { status, reason? }
  if (LIVE.bookings) {
    const updated = await adminFetch<RawBooking>(`/admin/bookings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, reason }),
    });
    window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
    return normalizeBooking(updated);
  }
  const index = store.bookings.findIndex((b) => b.id === id);
  if (index === -1) throw new Error("Booking not found.");
  const current = store.bookings[index];
  if (!canTransitionBooking(current.status, status)) {
    throw new Error(`A ${current.status} booking cannot move to ${status}.`);
  }
  if (status === "cancelled" && !reason) {
    throw new Error("A reason is required to cancel a booking.");
  }
  const updated: AdminBooking = {
    ...current,
    status,
    ...(status === "cancelled" ? { cancelledAt: new Date().toISOString(), cancelReason: reason } : {}),
  };
  store.bookings[index] = updated;
  return delay(clone(updated));
}

/* ----------------------------------------------------------------------------------------- */
/* Users                                                                                       */
/* ----------------------------------------------------------------------------------------- */

export async function getUsers(): Promise<{ count: number; users: AdminUser[] }> {
  // Real endpoint: GET /admin/users
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<{ count: number; users: AdminUser[] }>("/admin/users");
    return adminFetch<{ count: number; users: AdminUser[] }>("/admin/users");
  }
  const users = computeUsers().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return delay({ count: users.length, users });
}

export async function getUser(id: string): Promise<{ user: AdminUser; bookings: AdminBooking[] }> {
  // Real endpoint: GET /admin/users/{id}
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<{ user: AdminUser; bookings: AdminBooking[] }>(`/admin/users/${id}`);
    return adminFetch<{ user: AdminUser; bookings: AdminBooking[] }>(`/admin/users/${id}`);
  }
  const user = computeUsers().find((u) => u.id === id);
  if (!user) throw new Error("User not found.");
  const bookings = store.bookings
    .filter((b) => b.userId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return delay({ user: clone(user), bookings: clone(bookings) });
}

/* ----------------------------------------------------------------------------------------- */
/* Destinations                                                                                */
/* ----------------------------------------------------------------------------------------- */

export async function getDestinations(): Promise<{ count: number; destinations: AdminDestination[] }> {
  // Real endpoint: GET /admin/destinations
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<{ count: number; destinations: AdminDestination[] }>("/admin/destinations");
    return adminFetch<{ count: number; destinations: AdminDestination[] }>("/admin/destinations");
  }
  const destinations = clone(store.destinations);
  return delay({ count: destinations.length, destinations });
}

export async function createDestination(
  input: Omit<AdminDestination, "id" | "isActive"> & { id?: string }
): Promise<AdminDestination> {
  // Real endpoint: POST /admin/destinations
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AdminDestination>("/admin/destinations", { method: "POST", body: JSON.stringify(input) });
    return adminFetch<AdminDestination>("/admin/destinations", { method: "POST", body: JSON.stringify(input) });
  }
  const id = input.id?.trim() || slugify(input.name);
  if (store.destinations.some((d) => d.id === id)) {
    throw new Error("A destination with this id already exists.");
  }
  const created: AdminDestination = { ...input, id, isActive: true };
  store.destinations = [created, ...store.destinations];
  return delay(clone(created));
}

export async function updateDestination(
  id: string,
  input: Partial<Omit<AdminDestination, "id">>
): Promise<AdminDestination> {
  // Real endpoint: PUT /admin/destinations/{id}
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AdminDestination>(`/admin/destinations/${id}`, { method: "PUT", body: JSON.stringify(input) });
    return adminFetch<AdminDestination>(`/admin/destinations/${id}`, { method: "PUT", body: JSON.stringify(input) });
  }
  const index = store.destinations.findIndex((d) => d.id === id);
  if (index === -1) throw new Error("Destination not found.");
  const updated = { ...store.destinations[index], ...input, id };
  store.destinations[index] = updated;
  return delay(clone(updated));
}

export async function setDestinationActive(id: string, isActive: boolean): Promise<AdminDestination> {
  // Real endpoint: PATCH /admin/destinations/{id}/active  body { isActive }
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AdminDestination>(`/admin/destinations/${id}/active`, { method: "PATCH", body: JSON.stringify({ isActive }) });
    return adminFetch<AdminDestination>(`/admin/destinations/${id}/active`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  }
  const index = store.destinations.findIndex((d) => d.id === id);
  if (index === -1) throw new Error("Destination not found.");
  store.destinations[index] = { ...store.destinations[index], isActive };
  return delay(clone(store.destinations[index]));
}

/* ----------------------------------------------------------------------------------------- */
/* Packages                                                                                     */
/* ----------------------------------------------------------------------------------------- */

export async function getPackages(): Promise<{ count: number; packages: AdminPackage[] }> {
  // Real endpoint: GET /admin/packages
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<{ count: number; packages: AdminPackage[] }>("/admin/packages");
    return adminFetch<{ count: number; packages: AdminPackage[] }>("/admin/packages");
  }
  const packages = clone(store.packages);
  return delay({ count: packages.length, packages });
}

export async function createPackage(
  input: Omit<AdminPackage, "id" | "isActive"> & { id?: string }
): Promise<AdminPackage> {
  // Real endpoint: POST /admin/packages
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AdminPackage>("/admin/packages", { method: "POST", body: JSON.stringify(input) });
    return adminFetch<AdminPackage>("/admin/packages", { method: "POST", body: JSON.stringify(input) });
  }
  const id = input.id?.trim() || slugify(input.title);
  if (store.packages.some((p) => p.id === id)) {
    throw new Error("A package with this id already exists.");
  }
  const created: AdminPackage = { ...input, id, isActive: true };
  store.packages = [created, ...store.packages];
  return delay(clone(created));
}

export async function updatePackage(id: string, input: Partial<Omit<AdminPackage, "id">>): Promise<AdminPackage> {
  // Real endpoint: PUT /admin/packages/{id}
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AdminPackage>(`/admin/packages/${id}`, { method: "PUT", body: JSON.stringify(input) });
    return adminFetch<AdminPackage>(`/admin/packages/${id}`, { method: "PUT", body: JSON.stringify(input) });
  }
  const index = store.packages.findIndex((p) => p.id === id);
  if (index === -1) throw new Error("Package not found.");
  const updated = { ...store.packages[index], ...input, id };
  store.packages[index] = updated;
  return delay(clone(updated));
}

export async function setPackageActive(id: string, isActive: boolean): Promise<AdminPackage> {
  // Real endpoint: PATCH /admin/packages/{id}/active  body { isActive }
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AdminPackage>(`/admin/packages/${id}/active`, { method: "PATCH", body: JSON.stringify({ isActive }) });
    return adminFetch<AdminPackage>(`/admin/packages/${id}/active`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  }
  const index = store.packages.findIndex((p) => p.id === id);
  if (index === -1) throw new Error("Package not found.");
  store.packages[index] = { ...store.packages[index], isActive };
  return delay(clone(store.packages[index]));
}

/* ----------------------------------------------------------------------------------------- */
/* Enquiries                                                                                    */
/* ----------------------------------------------------------------------------------------- */

export async function getEnquiries(): Promise<{ count: number; enquiries: Enquiry[] }> {
  // Real endpoint: GET /admin/enquiries
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<{ count: number; enquiries: Enquiry[] }>("/admin/enquiries");
    return adminFetch<{ count: number; enquiries: Enquiry[] }>("/admin/enquiries");
  }
  const enquiries = clone(store.enquiries).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return delay({ count: enquiries.length, enquiries });
}

export async function updateEnquiry(
  id: string,
  input: { status?: EnquiryStatus; adminNote?: string }
): Promise<Enquiry> {
  // Real endpoint: PATCH /admin/enquiries/{id}  body { status?, adminNote? }
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<Enquiry>(`/admin/enquiries/${id}`, { method: "PATCH", body: JSON.stringify(input) });
    return adminFetch<Enquiry>(`/admin/enquiries/${id}`, { method: "PATCH", body: JSON.stringify(input) });
  }
  const index = store.enquiries.findIndex((e) => e.id === id);
  if (index === -1) throw new Error("Enquiry not found.");
  store.enquiries[index] = { ...store.enquiries[index], ...input };
  return delay(clone(store.enquiries[index]));
}

/* ----------------------------------------------------------------------------------------- */
/* Analytics                                                                                    */
/* ----------------------------------------------------------------------------------------- */

export async function getAnalytics(): Promise<AnalyticsData> {
  // Real endpoint: GET /admin/analytics
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AnalyticsData>("/admin/analytics");
    return adminFetch<AnalyticsData>("/admin/analytics");
  }

  // Analytics are worked out from the real bookings once the bookings section is live.
  const bookings = LIVE.bookings ? (await getBookings()).bookings : store.bookings;
  const nonCancelled = bookings.filter((b) => b.status !== "cancelled");

  const destinationCounts = new Map<string, number>();
  const packageCounts = new Map<string, number>();
  const monthCounts = new Map<string, number>();
  const durationCounts = new Map<number, number>();

  for (const b of bookings) {
    const pkg = store.packages.find((p) => p.id === b.packageId);
    packageCounts.set(b.packageId, (packageCounts.get(b.packageId) ?? 0) + 1);
    if (pkg) {
      durationCounts.set(pkg.durationDays, (durationCounts.get(pkg.durationDays) ?? 0) + 1);
      for (const destId of pkg.destinationIds) {
        destinationCounts.set(destId, (destinationCounts.get(destId) ?? 0) + 1);
      }
    }
    const month = new Date(b.startDate).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
    monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
  }

  const popularDestinations = [...destinationCounts.entries()]
    .map(([destinationId, count]) => ({
      destinationId,
      name: store.destinations.find((d) => d.id === destinationId)?.name ?? destinationId,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const popularPackages = [...packageCounts.entries()]
    .map(([packageId, count]) => ({
      packageId,
      title: store.packages.find((p) => p.id === packageId)?.title ?? packageId,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const bookingsByMonth = [...monthCounts.entries()]
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => new Date(`1 ${a.month}`).getTime() - new Date(`1 ${b.month}`).getTime());

  const tripLengthDistribution = [...durationCounts.entries()]
    .map(([durationDays, count]) => ({ durationDays, count }))
    .sort((a, b) => a.durationDays - b.durationDays);

  const data: AnalyticsData = {
    totalBookings: bookings.length,
    pendingBookings: bookings.filter((b) => b.status === "pending").length,
    confirmedBookings: bookings.filter((b) => b.status === "confirmed").length,
    cancelledBookings: bookings.filter((b) => b.status === "cancelled").length,
    completedBookings: bookings.filter((b) => b.status === "completed").length,
    bookedValueNPR: nonCancelled.reduce((sum, b) => sum + b.totalPriceNPR, 0),
    popularDestinations,
    popularPackages,
    bookingsByMonth,
    tripLengthDistribution,
  };

  return delay(data);
}

/* ----------------------------------------------------------------------------------------- */
/* Admin profile & password                                                                     */
/* ----------------------------------------------------------------------------------------- */

export async function updateAdminProfile(input: {
  id: string;
  fullName: string;
  phone?: string;
  country?: string;
}): Promise<AdminUser> {
  // Real endpoint: PATCH /users/{id}
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<AdminUser>(`/users/${input.id}`, { method: "PATCH", body: JSON.stringify(input) });
    return adminFetch<AdminUser>(`/users/${input.id}`, { method: "PATCH", body: JSON.stringify(input) });
  }
  const index = store.users.findIndex((u) => u.id === input.id);
  if (index === -1) throw new Error("User not found.");
  store.users[index] = {
    ...store.users[index],
    fullName: input.fullName,
    phone: input.phone,
    country: input.country,
  };
  return delay(clone(computeUsers().find((u) => u.id === input.id)!));
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ success: true }> {
  // Real endpoint: POST /auth/change-password  body { currentPassword, newPassword }
  if (!USE_MOCK) {
    // TODO(api): return adminFetch<{ success: true }>("/auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });
    return adminFetch<{ success: true }>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }
  if (currentPassword.length < 1) throw new Error("Current password is required.");
  if (newPassword.length < 8) throw new Error("New password must be at least 8 characters.");
  if (newPassword === currentPassword) throw new Error("New password must be different from the current password.");
  return delay({ success: true as const });
}
