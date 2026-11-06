import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/admin/ui/PageHeader";
import SearchInput from "../../components/admin/ui/SearchInput";
import FilterTabs from "../../components/admin/ui/FilterTabs";
import DataTable, { type DataTableColumn } from "../../components/admin/ui/DataTable";
import EmptyState from "../../components/admin/ui/EmptyState";
import ErrorState from "../../components/admin/ui/ErrorState";
import StatusBadge, { type BadgeStatus } from "../../components/admin/ui/StatusBadge";
import { getUsers } from "../../services/adminData";
import type { AdminUser } from "../../types/admin";

type FilterValue = "all" | "user" | "admin";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterValue>("all");

  const load = () => {
    setLoading(true);
    setError("");
    getUsers()
      .then((res) => setUsers(res.users))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load users."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const all = users?.length ?? 0;
    const customers = users?.filter((u) => u.role === "user").length ?? 0;
    return { all, customers, admins: all - customers };
  }, [users]);

  const filtered = useMemo(() => {
    if (!users) return [];
    const q = search.toLowerCase();
    return users
      .filter((u) => filter === "all" || u.role === filter)
      .filter((u) => !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search, filter]);

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: "avatar",
      header: "",
      className: "w-14",
      render: (u) => {
        const initials = u.fullName
          .split(" ")
          .map((n) => n[0])
          .slice(0, 2)
          .join("")
          .toUpperCase();
        return (
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ backgroundColor: u.avatarColor }}
          >
            {initials}
          </span>
        );
      },
    },
    { key: "name", header: "Name", render: (u) => <span className="font-semibold text-slate-800">{u.fullName}</span> },
    { key: "email", header: "Email", render: (u) => <span className="text-slate-600">{u.email}</span> },
    { key: "phone", header: "Phone", render: (u) => <span className="text-slate-600">{u.phone || "-"}</span> },
    { key: "country", header: "Country", render: (u) => <span className="text-slate-600">{u.country || "-"}</span> },
    {
      key: "role",
      header: "Role",
      render: (u) => <StatusBadge status={u.role as BadgeStatus} label={u.role === "admin" ? "Admin" : "Customer"} />,
    },
    { key: "joined", header: "Joined", render: (u) => <span className="text-slate-500">{formatDate(u.createdAt)}</span> },
    {
      key: "bookings",
      header: "Bookings",
      render: (u) => <span className="font-semibold text-slate-700">{u.bookingCount}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Users" subtitle="Search customers and see their booking history." />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email..." />
        <FilterTabs
          tabs={[
            { value: "all", label: "All", count: counts.all },
            { value: "user", label: "Customers", count: counts.customers },
            { value: "admin", label: "Admins", count: counts.admins },
          ]}
          active={filter}
          onChange={setFilter}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !loading && filtered.length === 0 ? (
          <EmptyState title="No users found" description="Try a different search or filter." />
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            rowKey={(u) => u.id}
            loading={loading}
            onRowClick={(u) => navigate(`/admin/users/${u.id}`)}
            minWidthClassName="min-w-220"
          />
        )}
      </div>
    </div>
  );
}
