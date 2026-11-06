import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Pencil,
  X,
  Check,
  LogOut,
  Mail,
  Phone,
  Globe2,
  CalendarDays,
  Briefcase,
  MapPin,
  Users,
  Ban,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBookings } from "../context/BookingContext";
import { formatNPR } from "../utils/currency";
import { cn } from "../utils/cn";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-500 ring-slate-200",
  completed: "bg-teal-50 text-teal-700 ring-teal-200",
};

export default function ProfilePanel({ onLogout }: { onLogout?: () => void }) {
  const { currentUser, updateProfile, logout } = useAuth();
  const { bookings, loadBookings, cancelBooking } = useBookings();
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    fullName: currentUser?.fullName ?? "",
    phone: currentUser?.phone ?? "",
    country: currentUser?.country ?? "",
  });

  // Load bookings from localStorage into context when panel mounts or user changes
  useEffect(() => {
    if (currentUser) loadBookings(currentUser.id);
  }, [currentUser, loadBookings]);

  if (!currentUser) return null;

  const initials = currentUser.fullName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const memberSince = new Date(currentUser.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const handleSave = () => {
    updateProfile(form);
    setIsEditing(false);
  };

  const handleCancelBooking = (id: string) => {
    cancelBooking(id); // ✅ Context updates instantly — no refreshKey needed
  };

  const confirmedCount = bookings.filter((b) => b.status !== "cancelled").length;

  return (
    <div className="flex h-full flex-col">
      {/* Profile header */}
      <div className="bg-linear-to-br from-teal-600 via-teal-700 to-emerald-800 px-6 pb-8 pt-6 text-white">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-bold ring-4 ring-white/30"
            style={{ backgroundColor: currentUser.avatarColor }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{currentUser.fullName}</p>
            <p className="flex items-center gap-1 truncate text-sm text-teal-100">
              <Mail className="h-3.5 w-3.5 shrink-0" /> {currentUser.email}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-teal-200">
              <CalendarDays className="h-3.5 w-3.5" /> Member since {memberSince}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/10 p-3 text-center backdrop-blur">
            <p className="text-2xl font-extrabold">{confirmedCount}</p>
            <p className="text-xs text-teal-100">Active Bookings</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3 text-center backdrop-blur">
            <p className="text-2xl font-extrabold">{bookings.length}</p>
            <p className="text-xs text-teal-100">Total Trips Booked</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {/* Personal info */}
        <div className="rounded-2xl border border-slate-200 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Personal Information</h3>
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
            ) : (
              <div className="flex gap-1">
                <button
                  onClick={handleSave}
                  className="flex items-center gap-1 rounded-lg bg-teal-600 px-2 py-1 text-xs font-semibold text-white hover:bg-teal-700"
                >
                  <Check className="h-3.5 w-3.5" /> Save
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setForm({ fullName: currentUser.fullName, phone: currentUser.phone ?? "", country: currentUser.country ?? "" });
                  }}
                  className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            )}
          </div>

          {!isEditing ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="h-4 w-4 text-teal-600" /> {currentUser.phone || "Not provided"}
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Globe2 className="h-4 w-4 text-teal-600" /> {currentUser.country || "Not provided"}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Full Name</label>
                <input
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  placeholder="+977 98XXXXXXXX"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">Country</label>
                <input
                  value={form.country}
                  onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  placeholder="Your country"
                />
              </div>
            </div>
          )}
        </div>

        {/* Bookings */}
        <div className="mt-6">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500">
            <Briefcase className="h-4 w-4" /> My Bookings
          </h3>
          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center">
              <p className="text-sm text-slate-500">You haven't booked any trips yet.</p>
              <Link
                to="/packages"
                className="mt-3 inline-block rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Browse Packages
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/packages/${b.packageId}`} className="font-semibold text-slate-900 hover:text-teal-700">
                      {b.packageTitle}
                    </Link>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1", STATUS_STYLES[b.status])}>
                      {b.status}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {b.startDate}</span>
                    <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {b.travelers} traveler(s)</span>
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {formatNPR(b.totalPriceNPR)}</span>
                  </div>
                  {b.status === "pending" && (
                    <button
                      onClick={() => handleCancelBooking(b.id)}
                      className="mt-3 flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                    >
                      <Ban className="h-3.5 w-3.5" /> Cancel booking
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200 p-4">
        <button
          onClick={() => {
            logout();
            onLogout?.();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100"
        >
          <LogOut className="h-4 w-4" /> Log Out
        </button>
      </div>
    </div>
  );
}
