import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  CalendarCheck,
  CalendarDays,
  Check,
  CircleCheck,
  Clock,
  Mail,
  Phone,
  StickyNote,
  Users,
} from "lucide-react";
import PageHeader from "../../components/admin/ui/PageHeader";
import ErrorState from "../../components/admin/ui/ErrorState";
import StatusBadge, { type BadgeStatus } from "../../components/admin/ui/StatusBadge";
import ConfirmDialog from "../../components/admin/ui/ConfirmDialog";
import { useToast } from "../../components/admin/ui/ToastProvider";
import { getBooking, updateBookingStatus, USERS_LIVE } from "../../services/adminData";
import type { AdminBooking, BookingStatus } from "../../types/admin";
import { formatNPR } from "../../utils/currency";
import { cn } from "../../utils/cn";

function formatDate(value?: string): string {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const TIMELINE: { status: BookingStatus; label: string; icon: typeof Clock }[] = [
  { status: "pending", label: "Requested", icon: Clock },
  { status: "confirmed", label: "Confirmed", icon: CircleCheck },
  { status: "completed", label: "Completed", icon: CalendarCheck },
];

export default function AdminBookingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [booking, setBooking] = useState<AdminBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingAction, setPendingAction] = useState<"confirm" | "complete" | "cancel" | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    setError("");
    getBooking(id)
      .then(setBooking)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the booking."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAction = async (reason?: string) => {
    if (!booking || !pendingAction) return;
    const nextStatus: BookingStatus =
      pendingAction === "confirm" ? "confirmed" : pendingAction === "complete" ? "completed" : "cancelled";
    setActionLoading(true);
    try {
      const updated = await updateBookingStatus(booking.id, nextStatus, reason);
      setBooking(updated);
      showToast(`Booking marked as ${nextStatus}.`);
      setPendingAction(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update the booking.", "error");
    } finally {
      setActionLoading(false);
    }
  };

  if (error) {
    return (
      <div className="space-y-6">
        <Link to="/admin/bookings" className="flex w-fit items-center gap-1 text-sm font-semibold text-teal-700">
          <ArrowLeft className="h-4 w-4" /> Back to bookings
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <ErrorState message={error} onRetry={load} />
        </div>
      </div>
    );
  }

  if (loading || !booking) {
    return (
      <div className="space-y-6">
        <Link to="/admin/bookings" className="flex w-fit items-center gap-1 text-sm font-semibold text-teal-700">
          <ArrowLeft className="h-4 w-4" /> Back to bookings
        </Link>
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 rounded-lg bg-slate-200" />
          <div className="h-48 rounded-2xl bg-slate-100" />
        </div>
      </div>
    );
  }

  const timelineIndex = TIMELINE.findIndex((t) => t.status === booking.status);
  const isCancelled = booking.status === "cancelled";

  return (
    <div className="space-y-6">
      <Link to="/admin/bookings" className="flex w-fit items-center gap-1 text-sm font-semibold text-teal-700">
        <ArrowLeft className="h-4 w-4" /> Back to bookings
      </Link>

      <PageHeader
        title={`Booking ${booking.id}`}
        subtitle={`Booked on ${formatDate(booking.createdAt)}`}
        actions={<StatusBadge status={booking.status as BadgeStatus} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-400">Customer</h3>
            <div className="mt-3 space-y-2 text-sm">
              <p className="text-base font-bold text-slate-900">{booking.fullName}</p>
              <p className="flex items-center gap-2 text-slate-600">
                <Mail className="h-4 w-4 text-teal-600" /> {booking.email}
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <Phone className="h-4 w-4 text-teal-600" /> {booking.phone || "Not provided"}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-400">Trip</h3>
            <div className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-400">Package</p>
                <p className="font-semibold text-slate-800">{booking.packageTitle}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Start date</p>
                <p className="flex items-center gap-1 font-semibold text-slate-800">
                  <CalendarDays className="h-3.5 w-3.5 text-teal-600" /> {formatDate(booking.startDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Travelers</p>
                <p className="flex items-center gap-1 font-semibold text-slate-800">
                  <Users className="h-3.5 w-3.5 text-teal-600" /> {booking.travelers}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Total</p>
                <p className="font-semibold text-slate-800">{formatNPR(booking.totalPriceNPR)}</p>
              </div>
            </div>
            {booking.notes && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /> {booking.notes}
              </div>
            )}
          </section>

          {isCancelled && (
            <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <h3 className="flex items-center gap-2 text-sm font-bold text-red-800">
                <Ban className="h-4 w-4" /> Cancelled
              </h3>
              <p className="mt-2 text-sm text-red-700">Cancelled on {formatDate(booking.cancelledAt)}</p>
              {booking.cancelReason && <p className="mt-1 text-sm text-red-700">Reason: {booking.cancelReason}</p>}
            </section>
          )}

          {!isCancelled && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-400">Status timeline</h3>
              <ol className="flex items-center gap-2">
                {TIMELINE.map((step, index) => {
                  const reached = index <= timelineIndex;
                  return (
                    <li key={step.status} className="flex flex-1 items-center gap-2">
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                          reached ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-400"
                        )}
                      >
                        <step.icon className="h-4 w-4" />
                      </span>
                      <span className={cn("text-xs font-semibold", reached ? "text-slate-800" : "text-slate-400")}>
                        {step.label}
                      </span>
                      {index < TIMELINE.length - 1 && (
                        <span className={cn("h-0.5 flex-1", index < timelineIndex ? "bg-teal-600" : "bg-slate-200")} />
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>

        <aside className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-400">Actions</h3>
          {booking.status === "pending" && (
            <>
              <button
                type="button"
                onClick={() => setPendingAction("confirm")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                <Check className="h-4 w-4" /> Confirm booking
              </button>
              <button
                type="button"
                onClick={() => setPendingAction("cancel")}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50"
              >
                <Ban className="h-4 w-4" /> Cancel booking
              </button>
            </>
          )}
          {booking.status === "confirmed" && (
            <>
              <button
                type="button"
                onClick={() => setPendingAction("complete")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
              >
                <CalendarCheck className="h-4 w-4" /> Mark completed
              </button>
              <button
                type="button"
                onClick={() => setPendingAction("cancel")}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50"
              >
                <Ban className="h-4 w-4" /> Cancel booking
              </button>
            </>
          )}
          {(booking.status === "cancelled" || booking.status === "completed") && (
            <p className="text-sm text-slate-400">This booking is in a final state. No further actions are available.</p>
          )}
          {USERS_LIVE && (
            <button
              type="button"
              onClick={() => navigate(`/admin/users/${booking.userId}`)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100"
            >
              View customer profile
            </button>
          )}
        </aside>
      </div>

      <ConfirmDialog
        isOpen={pendingAction === "confirm"}
        onClose={() => setPendingAction(null)}
        onConfirm={() => handleAction()}
        title="Confirm this booking?"
        description="The customer will be notified that their trip is confirmed."
        confirmLabel="Confirm booking"
        loading={actionLoading}
      />
      <ConfirmDialog
        isOpen={pendingAction === "complete"}
        onClose={() => setPendingAction(null)}
        onConfirm={() => handleAction()}
        title="Mark this trip as completed?"
        description="This marks the trip as finished. This action is final."
        confirmLabel="Mark completed"
        loading={actionLoading}
      />
      <ConfirmDialog
        isOpen={pendingAction === "cancel"}
        onClose={() => setPendingAction(null)}
        onConfirm={(reason) => handleAction(reason)}
        title="Cancel this booking?"
        description="This action is final and cannot be undone. Please provide a reason for the customer's record."
        confirmLabel="Cancel booking"
        tone="danger"
        requireReason
        reasonLabel="Cancellation reason"
        loading={actionLoading}
      />
    </div>
  );
}
