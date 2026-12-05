import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Mail, MapPin, Phone, Save, Tag, Users, Wallet } from "lucide-react";
import PageHeader from "../../components/admin/ui/PageHeader";
import SearchInput from "../../components/admin/ui/SearchInput";
import FilterTabs from "../../components/admin/ui/FilterTabs";
import EmptyState from "../../components/admin/ui/EmptyState";
import ErrorState from "../../components/admin/ui/ErrorState";
import Drawer from "../../components/admin/ui/Drawer";
import StatusBadge, { type BadgeStatus } from "../../components/admin/ui/StatusBadge";
import { inputClassName } from "../../components/admin/ui/FormField";
import { useToast } from "../../components/admin/ui/ToastProvider";
import { getEnquiries, updateEnquiry } from "../../services/adminData";
import { useCatalog } from "../../context/CatalogContext";
import type { Enquiry, EnquiryStatus } from "../../types/admin";

type FilterValue = "all" | EnquiryStatus;

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const STATUS_OPTIONS: { value: EnquiryStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "contacted", label: "Contacted" },
  { value: "confirmed", label: "Confirmed" },
  { value: "closed", label: "Closed" },
];

export default function AdminEnquiries() {
  const { showToast } = useToast();
  const { getDestinationById } = useCatalog();
  const [enquiries, setEnquiries] = useState<Enquiry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterValue>("all");

  const [active, setActive] = useState<Enquiry | null>(null);
  const [status, setStatus] = useState<EnquiryStatus>("pending");
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    getEnquiries()
      .then((res) => setEnquiries(res.enquiries))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load enquiries."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const all = enquiries?.length ?? 0;
    const byStatus = (s: EnquiryStatus) => enquiries?.filter((e) => e.status === s).length ?? 0;
    return {
      all,
      pending: byStatus("pending"),
      contacted: byStatus("contacted"),
      confirmed: byStatus("confirmed"),
      closed: byStatus("closed"),
    };
  }, [enquiries]);

  const filtered = useMemo(() => {
    if (!enquiries) return [];
    const q = search.toLowerCase();
    return enquiries
      .filter((e) => filter === "all" || e.status === filter)
      .filter((e) => !q || e.fullName.toLowerCase().includes(q) || e.email.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [enquiries, search, filter]);

  const openEnquiry = (e: Enquiry) => {
    setActive(e);
    setStatus(e.status);
    setAdminNote(e.adminNote ?? "");
  };

  const handleSave = async () => {
    if (!active) return;
    setSaving(true);
    try {
      const updated = await updateEnquiry(active.id, { status, adminNote: adminNote.trim() || undefined });
      setEnquiries((prev) => prev?.map((e) => (e.id === active.id ? updated : e)) ?? prev);
      showToast("Enquiry updated.");
      setActive(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update the enquiry.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Enquiries" subtitle="Custom-trip requests sent in by prospective travelers." />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name or email..." />
        <FilterTabs
          tabs={[
            { value: "all", label: "All", count: counts.all },
            { value: "pending", label: "Pending", count: counts.pending },
            { value: "contacted", label: "Contacted", count: counts.contacted },
            { value: "confirmed", label: "Confirmed", count: counts.confirmed },
            { value: "closed", label: "Closed", count: counts.closed },
          ]}
          active={filter}
          onChange={setFilter}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !loading && filtered.length === 0 ? (
          <EmptyState title="No enquiries found" description="Try a different search or status filter." />
        ) : loading ? (
          <div className="px-5 py-10 text-center text-slate-400">Loading enquiries...</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => openEnquiry(e)}
                  className="flex w-full flex-col gap-2 px-5 py-4 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-800">{e.fullName}</p>
                    <p className="text-xs text-slate-400">{e.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {e.destinationId ? getDestinationById(e.destinationId)?.name ?? e.destinationId : "Any"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {e.travelers}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" /> {formatDate(e.createdAt)}
                    </span>
                    <StatusBadge status={e.status as BadgeStatus} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Drawer
        isOpen={Boolean(active)}
        onClose={() => setActive(null)}
        title={active?.fullName ?? ""}
        description={active ? `Submitted ${formatDate(active.createdAt)}` : undefined}
        footer={
          active && (
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          )
        }
      >
        {active && (
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">Customer</h3>
              <div className="mt-2 space-y-1.5 text-sm">
                <p className="flex items-center gap-2 text-slate-600">
                  <Mail className="h-4 w-4 text-teal-600" /> {active.email}
                </p>
                <p className="flex items-center gap-2 text-slate-600">
                  <Phone className="h-4 w-4 text-teal-600" /> {active.phone}
                </p>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">Trip requirements</h3>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Destination</p>
                  <p className="font-semibold text-slate-800">
                    {active.destinationId ? getDestinationById(active.destinationId)?.name ?? active.destinationId : "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Travelers</p>
                  <p className="flex items-center gap-1 font-semibold text-slate-800">
                    <Users className="h-3.5 w-3.5 text-teal-600" /> {active.travelers}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Duration</p>
                  <p className="font-semibold text-slate-800">{active.durationDays} days</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Budget</p>
                  <p className="flex items-center gap-1 font-semibold capitalize text-slate-800">
                    <Wallet className="h-3.5 w-3.5 text-teal-600" /> {active.budgetLevel ?? "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Travel month</p>
                  <p className="font-semibold text-slate-800">{active.travelMonth ?? "Flexible"}</p>
                </div>
              </div>
              <div className="mt-3">
                <p className="flex items-center gap-1 text-xs text-slate-400">
                  <Tag className="h-3.5 w-3.5" /> Interests
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {active.interests.map((i) => (
                    <span key={i} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-600">
                      {i}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                <p className="text-xs text-slate-400">Message</p>
                <p className="mt-1 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{active.message}</p>
              </div>
            </section>

            <section>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor="enq-status">
                Status
              </label>
              <select
                id="enq-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as EnquiryStatus)}
                className={inputClassName}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </section>

            <section>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor="enq-note">
                Admin note
              </label>
              <textarea
                id="enq-note"
                rows={4}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Internal notes about this enquiry..."
                className={inputClassName}
              />
            </section>
          </div>
        )}
      </Drawer>
    </div>
  );
}
