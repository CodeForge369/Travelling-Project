import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, CalendarCheck, Clock, Loader2, Map, Package, RefreshCcw, Users } from "lucide-react";
import { useAdmin } from "../../components/admin/useAdmin";
import { adminFetch, type BookingStatus, type DashboardData } from "../../services/adminApi";
import { formatNPR } from "../../utils/currency";
import { cn } from "../../utils/cn";

const STATUS_STYLE: Record<BookingStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  confirmed: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
  completed: "bg-teal-50 text-teal-700 ring-1 ring-teal-200",
};

function formatDate(value: string | null): string {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminDashboard() {
  const admin = useAdmin();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(() => {
    adminFetch<DashboardData>("/admin/dashboard")
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the dashboard."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const load = () => {
    setLoading(true);
    fetchDashboard();
  };

  const totals = data?.totals;
  const cards = [
    { label: "Total Users", to: "/admin/users", value: totals?.users, icon: Users, tone: "bg-sky-50 text-sky-600" },
    { label: "Destinations", to: "/admin/destinations", value: totals?.destinations, icon: Map, tone: "bg-violet-50 text-violet-600" },
    { label: "Packages", to: "/admin/packages", value: totals?.packages, icon: Package, tone: "bg-fuchsia-50 text-fuchsia-600" },
    { label: "Total Bookings", to: "/admin/bookings", value: totals?.bookings, icon: CalendarCheck, tone: "bg-teal-50 text-teal-600" },
    { label: "Pending Bookings", to: "/admin/bookings?status=pending", value: totals?.pendingBookings, icon: Clock, tone: "bg-amber-50 text-amber-600" },
    { label: "Confirmed Bookings", to: "/admin/bookings?status=confirmed", value: totals?.confirmedBookings, icon: CalendarCheck, tone: "bg-emerald-50 text-emerald-600" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Welcome back, {admin.fullName.split(" ")[0]}</h2>
          <p className="text-sm text-slate-500">Here is what is happening on GhumGham right now.</p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="flex w-fit items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCcw className={cn("h-4 w-4", loading && "animate-spin")} /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Could not load the dashboard</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {totals && totals.pendingBookings > 0 && (
        <Link
          to="/admin/bookings?status=pending"
          className="flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-500"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-bold text-amber-900">
                {totals.pendingBookings} booking{totals.pendingBookings > 1 ? "s are" : " is"} waiting for your decision
              </span>
              <span className="block text-xs text-amber-800">Customers hear from you as soon as you confirm or cancel.</span>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-amber-800">
            Review now <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      )}

      <section aria-label="Summary" className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <Link
            key={c.label}
            to={c.to}
            className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-teal-500"
          >
            <div className="flex items-start justify-between">
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", c.tone)}>
                <c.icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-slate-900">
              {c.value ?? (loading ? <Loader2 className="h-6 w-6 animate-spin text-slate-300" /> : "-")}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{c.label}</p>
          </Link>
        ))}
      </section>

      {totals && (
        <p className="text-sm text-slate-500">
          Also: {totals.cancelledBookings} cancelled, {totals.completedBookings} completed. Total Users counts customers
          only, not admins.
        </p>
      )}

      <section aria-label="Recent bookings" className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="font-bold text-slate-900">Recent bookings</h3>
          <Link
            to="/admin/bookings"
            className="flex items-center gap-1 text-sm font-semibold text-teal-600 transition hover:text-teal-800"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {data && data.recentBookings.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">No bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-170 text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Package</th>
                  <th className="px-5 py-3 font-semibold">Travelers</th>
                  <th className="px-5 py-3 font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Booked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.recentBookings ?? []).map((b) => (
                  <tr
                    key={b.id}
                    tabIndex={0}
                    onClick={() => navigate(`/admin/bookings/${b.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") navigate(`/admin/bookings/${b.id}`);
                    }}
                    className="cursor-pointer hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-800">{b.fullName}</p>
                      <p className="text-xs text-slate-400">{b.email}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{b.packageTitle}</td>
                    <td className="px-5 py-3 text-slate-700">{b.travelers}</td>
                    <td className="px-5 py-3 font-semibold text-slate-800">{formatNPR(b.totalPriceNPR)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-bold capitalize",
                          STATUS_STYLE[b.status] ?? STATUS_STYLE.pending
                        )}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(b.createdAt)}</td>
                  </tr>
                ))}
                {!data && loading && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
