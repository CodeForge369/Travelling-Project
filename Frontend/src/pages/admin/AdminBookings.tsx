import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import PageHeader from "../../components/admin/ui/PageHeader";
import SearchInput from "../../components/admin/ui/SearchInput";
import FilterTabs from "../../components/admin/ui/FilterTabs";
import DataTable, { type DataTableColumn } from "../../components/admin/ui/DataTable";
import Pagination from "../../components/admin/ui/Pagination";
import EmptyState from "../../components/admin/ui/EmptyState";
import ErrorState from "../../components/admin/ui/ErrorState";
import StatusBadge, { type BadgeStatus } from "../../components/admin/ui/StatusBadge";
import { getBookings } from "../../services/adminData";
import type { AdminBooking, BookingStatus } from "../../types/admin";
import { formatNPR } from "../../utils/currency";

type FilterValue = "all" | BookingStatus;
const PAGE_SIZE = 10;
const FILTER_VALUES: FilterValue[] = ["all", "pending", "confirmed", "completed", "cancelled"];

function isFilterValue(value: string | null): value is FilterValue {
  return value !== null && (FILTER_VALUES as string[]).includes(value);
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<AdminBooking[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // The status tab and the search text live in the URL (?status=pending&q=sita), so dashboard cards,
  // the header search and the bell can open this page already filtered, and the browser Back button works.
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") ?? "";
  const statusParam = searchParams.get("status");
  const filter: FilterValue = isFilterValue(statusParam) ? statusParam : "all";

  const updateParams = (patch: { q?: string; status?: FilterValue }) => {
    const next = new URLSearchParams(searchParams);
    if (patch.q !== undefined) {
      if (patch.q) next.set("q", patch.q);
      else next.delete("q");
    }
    if (patch.status !== undefined) {
      if (patch.status === "all") next.delete("status");
      else next.set("status", patch.status);
    }
    setSearchParams(next, { replace: true });
  };
  const setSearch = (q: string) => updateParams({ q });
  const setFilter = (status: FilterValue) => updateParams({ status });
  const [page, setPage] = useState(1);

  const load = () => {
    setLoading(true);
    setError("");
    getBookings()
      .then((res) => setBookings(res.bookings))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load bookings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  const counts = useMemo(() => {
    const all = bookings?.length ?? 0;
    const byStatus = (s: BookingStatus) => bookings?.filter((b) => b.status === s).length ?? 0;
    return {
      all,
      pending: byStatus("pending"),
      confirmed: byStatus("confirmed"),
      completed: byStatus("completed"),
      cancelled: byStatus("cancelled"),
    };
  }, [bookings]);

  const filtered = useMemo(() => {
    if (!bookings) return [];
    const q = search.toLowerCase();
    return bookings
      .filter((b) => filter === "all" || b.status === filter)
      .filter(
        (b) =>
          !q ||
          b.fullName.toLowerCase().includes(q) ||
          b.email.toLowerCase().includes(q) ||
          b.packageTitle.toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [bookings, search, filter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: DataTableColumn<AdminBooking>[] = [
    {
      key: "id",
      header: "Booking",
      render: (b) => <span className="font-mono text-xs text-slate-400">{b.id}</span>,
    },
    {
      key: "customer",
      header: "Customer",
      render: (b) => (
        <div>
          <p className="font-semibold text-slate-800">{b.fullName}</p>
          <p className="text-xs text-slate-400">{b.email}</p>
        </div>
      ),
    },
    { key: "package", header: "Package", render: (b) => <span className="text-slate-600">{b.packageTitle}</span> },
    { key: "travelers", header: "Travelers", render: (b) => <span className="text-slate-600">{b.travelers}</span> },
    {
      key: "total",
      header: "Total",
      render: (b) => <span className="font-semibold text-slate-800">{formatNPR(b.totalPriceNPR)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (b) => <StatusBadge status={b.status as BadgeStatus} />,
    },
    {
      key: "created",
      header: "Booked",
      render: (b) => <span className="text-slate-500">{formatDate(b.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" subtitle="Review, confirm, complete or cancel customer bookings." />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by customer, email, package or ID..." />
        <FilterTabs
          tabs={[
            { value: "all", label: "All", count: counts.all },
            { value: "pending", label: "Pending", count: counts.pending },
            { value: "confirmed", label: "Confirmed", count: counts.confirmed },
            { value: "completed", label: "Completed", count: counts.completed },
            { value: "cancelled", label: "Cancelled", count: counts.cancelled },
          ]}
          active={filter}
          onChange={setFilter}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !loading && pageRows.length === 0 ? (
          <EmptyState title="No bookings found" description="Try a different search or status filter." />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={pageRows}
              rowKey={(b) => b.id}
              loading={loading}
              onRowClick={(b) => navigate(`/admin/bookings/${b.id}`)}
              minWidthClassName="min-w-220"
            />
            <Pagination page={page} pageCount={pageCount} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
