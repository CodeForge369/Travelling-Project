import { useState, useEffect, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Users,
  Star,
  Check,
  X,
  CalendarDays,
  MapPin,
  CheckCircle2,
  LogIn,
  UserPlus,
} from "lucide-react";
import CatalogStatus from "../components/CatalogStatus";
import { useCatalog } from "../context/CatalogContext";
import { formatNPR } from "../utils/currency";
import { useAuth } from "../context/AuthContext";
import { useBookings } from "../context/BookingContext";

export default function PackageDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status, error, retry, getPackageById, getDestinationById } = useCatalog();
  const pkg = id ? getPackageById(id) : undefined;
  const { isAuthenticated, currentUser } = useAuth();
  const { addBooking, bookings, loadBookings } = useBookings();

  // ✅ Load bookings when user is logged in
  useEffect(() => {
    if (currentUser) loadBookings(currentUser.id);
  }, [currentUser]);

  // ✅ Check if user already booked this package
  const alreadyBooked = bookings.some(
    (b) => b.packageId === pkg?.id && b.status !== "cancelled"
  );

  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    fullName: currentUser?.fullName ?? "",
    email: currentUser?.email ?? "",
    phone: currentUser?.phone ?? "",
    travelers: 2,
    startDate: "",
    notes: "",
  });

  if (status !== "ready") {
    return <CatalogStatus status={status} error={error} onRetry={retry} label="Loading package..." />;
  }

  if (!pkg) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Package not found</h1>
        <Link to="/packages" className="mt-4 inline-block text-teal-700 hover:underline">
          Back to packages
        </Link>
      </div>
    );
  }

  const destinationNames = pkg.destinationIds
    .map((did) => getDestinationById(did)?.name)
    .filter(Boolean)
    .join(", ");

  const handleBookClick = () => {
    if (!isAuthenticated) {
      setShowAuthPrompt(true);
      return;
    }
    setForm((f) => ({
      ...f,
      fullName: currentUser?.fullName ?? f.fullName,
      email: currentUser?.email ?? f.email,
      phone: currentUser?.phone ?? f.phone,
    }));
    setShowBookingForm(true);
  };

  const handleSubmitBooking = (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    addBooking({
      userId: currentUser.id,
      packageId: pkg.id,
      packageTitle: pkg.title,
      travelers: form.travelers,
      startDate: form.startDate,
      totalPriceNPR: pkg.priceNPR * form.travelers,
      fullName: form.fullName,
      email: form.email,
      phone: form.phone,
      notes: form.notes,
    });
    setSubmitted(true);
  };

  return (
    <div>
      <div className="relative h-[45vh] min-h-85">
        <img src={pkg.image} alt={pkg.title} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-6 pb-10 lg:px-8">
          <Link to="/packages" className="mb-4 flex w-fit items-center gap-1 text-sm font-medium text-white/80 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to packages
          </Link>
          <span className="mb-2 inline-block w-fit rounded-full bg-teal-600 px-3 py-1 text-xs font-semibold capitalize text-white">
            {pkg.budgetLevel}
          </span>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">{pkg.title}</h1>
          <p className="mt-2 flex items-center gap-1 text-slate-200">
            <MapPin className="h-4 w-4" /> {destinationNames}
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-14 lg:grid-cols-3 lg:px-8">
        <div className="space-y-10 lg:col-span-2">
          <div className="flex flex-wrap gap-6 rounded-2xl border border-slate-200 bg-white p-5 text-sm">
            <span className="flex items-center gap-2 font-medium text-slate-700">
              <Clock className="h-4 w-4 text-teal-600" /> {pkg.durationDays} Days
            </span>
            <span className="flex items-center gap-2 font-medium text-slate-700">
              <Users className="h-4 w-4 text-teal-600" /> {pkg.groupSize}
            </span>
            <span className="flex items-center gap-2 font-medium text-slate-700">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {pkg.rating} ({pkg.reviewCount} reviews)
            </span>
            <span className="flex items-center gap-2 font-medium capitalize text-slate-700">
              Activity: {pkg.activityLevel}
            </span>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900">Overview</h2>
            <p className="mt-3 leading-relaxed text-slate-600">{pkg.summary}</p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900">Itinerary</h2>
            <div className="mt-4 space-y-4">
              {pkg.itinerary.map((day) => (
                <div key={day.day} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
                    {day.day}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">{day.title}</h3>
                    <p className="mt-1 text-sm text-slate-500">{day.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 font-bold text-slate-900">Inclusions</h3>
              <ul className="space-y-2">
                {pkg.inclusions.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-3 font-bold text-slate-900">Exclusions</h3>
              <ul className="space-y-2">
                {pkg.exclusions.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ── Booking Sidebar ── */}
        <div>
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-400">Starting from</p>
            <p className="text-3xl font-extrabold text-slate-900">{formatNPR(pkg.priceNPR)}</p>
            <p className="text-xs text-slate-400">per person</p>

            {/* ✅ Already Booked vs Request to Book */}
            {alreadyBooked ? (
              <div className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-green-400 bg-green-50 py-3 text-sm font-bold text-green-700">
                <Check className="h-4 w-4" />
                Already Booked ✅
              </div>
            ) : (
              <button
                onClick={handleBookClick}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                Request to Book
              </button>
            )}

            <p className="mt-3 text-center text-xs text-slate-400">
              No payment required now — our team will confirm availability.
            </p>
          </div>
        </div>
      </div>

      {/* ── Auth Prompt Modal ── */}
      {showAuthPrompt && (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
              <LogIn className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-center text-lg font-bold text-slate-900">Sign in to continue</h3>
            <p className="mt-1.5 text-center text-sm text-slate-500">
              Please log in or create a free account to request this booking.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={() => navigate("/login", { state: { from: `/packages/${pkg.id}` } })}
                className="flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                <LogIn className="h-4 w-4" /> Log In
              </button>
              <button
                onClick={() => navigate("/register")}
                className="flex items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                <UserPlus className="h-4 w-4" /> Create Account
              </button>
              <button
                onClick={() => setShowAuthPrompt(false)}
                className="mt-1 text-center text-xs font-medium text-slate-400 hover:text-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Booking Form Modal ── */}
      {showBookingForm && (
        <div className="fixed inset-0 z-110 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            {submitted ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">Booking Requested!</h3>
                <p className="mt-1.5 text-sm text-slate-500">
                  We've received your request for <strong>{pkg.title}</strong>. View it anytime from your profile.
                </p>
                <div className="mt-6 flex flex-col gap-2">
                  <button
                    onClick={() => navigate("/profile")}
                    className="rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
                  >
                    View My Bookings
                  </button>
                  <button
                    onClick={() => {
                      setShowBookingForm(false);
                      setSubmitted(false);
                    }}
                    className="rounded-xl bg-slate-100 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Book {pkg.title}</h3>
                  <button onClick={() => setShowBookingForm(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <form onSubmit={handleSubmitBooking} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                    <input
                      required
                      value={form.fullName}
                      onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">Travelers</label>
                      <input
                        type="number"
                        min={1}
                        value={form.travelers}
                        onChange={(e) => setForm((f) => ({ ...f, travelers: Number(e.target.value) }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <CalendarDays className="h-3.5 w-3.5" /> Preferred Start Date
                    </label>
                    <input
                      required
                      type="date"
                      value={form.startDate}
                        min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Notes (optional)</label>
                    <textarea
                      value={form.notes}
                      onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                      rows={2}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 text-sm font-semibold text-slate-700">
                    Total: {formatNPR(pkg.priceNPR * form.travelers)}
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-700"
                  >
                    Confirm Request
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}