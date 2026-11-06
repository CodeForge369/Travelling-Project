import { useEffect, useState } from "react";
import { BarChart3, CalendarCheck, Clock, Info, Wallet, XCircle } from "lucide-react";
import PageHeader from "../../components/admin/ui/PageHeader";
import ErrorState from "../../components/admin/ui/ErrorState";
import { getAnalytics } from "../../services/adminData";
import type { AnalyticsData } from "../../types/admin";
import { formatNPR } from "../../utils/currency";
import { cn } from "../../utils/cn";

function Bar({ label, value, max, suffix }: { label: string; value: number; max: number; suffix?: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
        <span className="truncate pr-2">{label}</span>
        <span>
          {value}
          {suffix}
        </span>
      </div>
      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-teal-600" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function ColumnChart({ data, title }: { data: { label: string; value: number }[]; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <h4 className="sr-only">{title}</h4>
      <div className="flex h-48 items-end gap-2" role="img" aria-label={title}>
        {data.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs font-bold text-slate-600">{d.value}</span>
            <div
              className="w-full rounded-t-md bg-teal-500"
              style={{ height: `${Math.max(4, (d.value / max) * 140)}px` }}
            />
            <span className="mt-1 text-[10px] font-semibold text-slate-400">{d.label}</span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Label</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusDonut({ data }: { data: { label: string; value: number; color: string }[] }) {
  const total = data.reduce((sum, d) => sum + d.value, 0) || 1;
  let cumulative = 0;
  const radius = 15.9155;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 36 36" className="h-36 w-36 shrink-0" role="img" aria-label="Booking status breakdown">
        <circle cx="18" cy="18" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="4" />
        {data.map((d) => {
          const fraction = d.value / total;
          const dash = fraction * circumference;
          const offset = (1 - cumulative / total) * circumference + circumference / 4;
          cumulative += d.value;
          return (
            <circle
              key={d.label}
              cx="18"
              cy="18"
              r={radius}
              fill="none"
              stroke={d.color}
              strokeWidth="4"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={offset}
              strokeLinecap="butt"
            />
          );
        })}
        <text x="18" y="19" textAnchor="middle" className="fill-slate-700 text-[6px] font-bold">
          {total}
        </text>
        <text x="18" y="24" textAnchor="middle" className="fill-slate-400 text-[3px]">
          bookings
        </text>
      </svg>
      <ul className="space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="font-semibold capitalize text-slate-700">{d.label}</span>
            <span className="text-slate-400">({d.value})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    getAnalytics()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load analytics."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle="Insights computed from real booking, package and destination data." />

      {error ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : loading || !data ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
          ))}
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "Total Bookings", value: data.totalBookings, icon: BarChart3, tone: "bg-teal-50 text-teal-600" },
              { label: "Pending", value: data.pendingBookings, icon: Clock, tone: "bg-amber-50 text-amber-600" },
              { label: "Confirmed", value: data.confirmedBookings, icon: CalendarCheck, tone: "bg-emerald-50 text-emerald-600" },
              { label: "Cancelled", value: data.cancelledBookings, icon: XCircle, tone: "bg-slate-100 text-slate-500" },
              { label: "Completed", value: data.completedBookings, icon: CalendarCheck, tone: "bg-sky-50 text-sky-600" },
              { label: "Booked Value", value: formatNPR(data.bookedValueNPR), icon: Wallet, tone: "bg-violet-50 text-violet-600" },
            ].map((c) => (
              <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", c.tone)}>
                  <c.icon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-2xl font-extrabold text-slate-900">{c.value}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{c.label}</p>
              </div>
            ))}
          </section>

          <p className="flex items-start gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            "Booked value" is the sum of totals for non-cancelled bookings — it reflects booking activity, not
            confirmed payments received.
          </p>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Booking status breakdown</h3>
              <StatusDonut
                data={[
                  { label: "pending", value: data.pendingBookings, color: "#f59e0b" },
                  { label: "confirmed", value: data.confirmedBookings, color: "#10b981" },
                  { label: "completed", value: data.completedBookings, color: "#0d9488" },
                  { label: "cancelled", value: data.cancelledBookings, color: "#94a3b8" },
                ]}
              />
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Bookings by travel month</h3>
              <ColumnChart
                title="Bookings by travel month"
                data={data.bookingsByMonth.map((m) => ({ label: m.month, value: m.count }))}
              />
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Most popular destinations</h3>
              <div className="space-y-3">
                {data.popularDestinations.map((d) => (
                  <Bar
                    key={d.destinationId}
                    label={d.name}
                    value={d.count}
                    max={Math.max(...data.popularDestinations.map((x) => x.count), 1)}
                  />
                ))}
                {data.popularDestinations.length === 0 && <p className="text-sm text-slate-400">No data yet.</p>}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Most popular packages</h3>
              <div className="space-y-3">
                {data.popularPackages.map((p) => (
                  <Bar
                    key={p.packageId}
                    label={p.title}
                    value={p.count}
                    max={Math.max(...data.popularPackages.map((x) => x.count), 1)}
                  />
                ))}
                {data.popularPackages.length === 0 && <p className="text-sm text-slate-400">No data yet.</p>}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Trip length distribution</h3>
              <ColumnChart
                title="Trip length distribution"
                data={data.tripLengthDistribution.map((t) => ({ label: `${t.durationDays}d`, value: t.count }))}
              />
            </section>
          </div>

          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
            <p className="flex items-center gap-2 font-bold text-slate-700">
              <Info className="h-4 w-4 text-slate-400" /> Not tracked yet
            </p>
            <p className="mt-1">
              Popular interests and budget ranges from enquiries are not aggregated by the system yet, so they are not
              shown here to avoid guessing.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
     