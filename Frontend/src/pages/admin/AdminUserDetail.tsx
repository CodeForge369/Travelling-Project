import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Globe, Mail, Phone } from "lucide-react";
import PageHeader from "../../components/admin/ui/PageHeader";
import ErrorState from "../../components/admin/ui/ErrorState";
import EmptyState from "../../components/admin/ui/EmptyState";
import DataTable, { type DataTableColumn } from "../../components/admin/ui/DataTable";
import StatusBadge, { type BadgeStatus } from "../../components/admin/ui/StatusBadge";
import { getUser } from "../../services/adminData";
import type { AdminBooking, AdminUser } from "../../types/admin";
import { formatNPR } from "../../utils/currency";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    if (!id) return;
    setLoading(true);
    setError("");
    getUser(id)
      .then((res) => {
        setUser(res.user);
        setBookings(res.bookings);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this user."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error) {
    return (
      <div className="space-y-6">
        <Link to="/admin/users" className="flex w-fit items-center gap-1 text-sm font-semibold text-teal-700">
          <ArrowLeft className="h-4 w-4" /> Back to users
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <ErrorState message={error} onRetry={load} />
        </div>
      </div>
    );
  }

  if (loading || !user) {
    return (
      <div className="space-y-6">
        <Link to="/admin/users" className="flex w-fit items-center gap-1 text-sm font-semibold text-teal-700">
          <ArrowLeft className="h-4 w-4" /> Back to users
        </Link>
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 rounded-lg bg-slate-200" />
          <div className="h-40 rounded-2xl bg-slate-100" />
        </div>
      </div>
    );
  }

  const initials = user.fullName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const columns: DataTableColumn<AdminBooking>[] = [
    { key: "package", header: "Package", render: (b) => <span className="font-semibold text-slate-800">{b.packageTitle}</span> },
    { key: "start", header: "Start date", render: (b) => <span className="text-slate-600">{formatDate(b.startDate)}</span> },
    { key: "travelers", header: "Travelers", render: (b) => <span className="text-slate-600">{b.travelers}</span> },
    { key: "total", header: "Total", render: (b) => <span className="font-semibold text-slate-800">{formatNPR(b.totalPriceNPR)}</span> },
    { key: "status", header: "Status", render: (b) => <StatusBadge status={b.status as BadgeStatus} /> },
  ];

  return (
    <div className="space-y-6">
      <Link to="/admin/users" className="flex w-fit items-center gap-1 text-sm font-semibold text-teal-700">
        <ArrowLeft className="h-4 w-4" /> Back to users
      </Link>

      <PageHeader title={user.fullName} subtitle={`Customer since ${formatDate(user.createdAt)}`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold text-white"
            style={{ backgroundColor: user.avatarColor }}
          >
            {initials}
          </span>
          <p className="mt-3 text-lg font-bold text-slate-900">{user.fullName}</p>
          <StatusBadge status={user.role as BadgeStatus} label={user.role === "admin" ? "Admin" : "Customer"} />
          <div className="mt-4 w-full space-y-2 text-left text-sm">
            <p className="flex items-center gap-2 text-slate-600">
              <Mail className="h-4 w-4 text-teal-600" /> {user.email}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <Phone className="h-4 w-4 text-teal-600" /> {user.phone || "Not provided"}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <Globe className="h-4 w-4 text-teal-600" /> {user.country || "Not provided"}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <CalendarDays className="h-4 w-4 text-teal-600" /> Joined {formatDate(user.createdAt)}
            </p>
          </div>
          <div className="mt-4 w-full rounded-xl bg-slate-50 p-3">
            <p className="text-2xl font-extrabold text-slate-900">{user.bookingCount}</p>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Total bookings</p>
          </div>
        </section>

        <div className="lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="font-bold text-slate-900">Booking history</h3>
            </div>
            {bookings.length === 0 ? (
              <EmptyState title="No bookings yet" description="This user hasn't made any bookings." />
            ) : (
              <DataTable
                columns={columns}
                rows={bookings}
                rowKey={(b) => b.id}
                onRowClick={(b) => navigate(`/admin/bookings/${b.id}`)}
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
