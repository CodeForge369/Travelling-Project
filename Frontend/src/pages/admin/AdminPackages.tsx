import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Image as ImageIcon, Pencil, Plus, Power, Trash2 } from "lucide-react";
import PageHeader from "../../components/admin/ui/PageHeader";
import SearchInput from "../../components/admin/ui/SearchInput";
import FilterTabs from "../../components/admin/ui/FilterTabs";
import DataTable, { type DataTableColumn } from "../../components/admin/ui/DataTable";
import EmptyState from "../../components/admin/ui/EmptyState";
import ErrorState from "../../components/admin/ui/ErrorState";
import Drawer from "../../components/admin/ui/Drawer";
import ConfirmDialog from "../../components/admin/ui/ConfirmDialog";
import FormField, { inputClassName, inputErrorClassName } from "../../components/admin/ui/FormField";
import ChipSelect from "../../components/admin/ui/Chipselect";
import StringListEditor from "../../components/admin/ui/StringListEditor";
import StatusBadge from "../../components/admin/ui/StatusBadge";
import { useToast } from "../../components/admin/ui/ToastProvider";
import {
  createPackage,
  getDestinations,
  getPackages,
  setPackageActive,
  updatePackage,
} from "../../services/adminData";
import type { AdminDestination, AdminPackage } from "../../types/admin";
import type { ActivityLevel, BudgetLevel, ItineraryDay, Season, TravelStyle } from "../../types/travel";
import { formatNPR } from "../../utils/currency";
import { cn } from "../../utils/cn";

type FilterValue = "all" | "active" | "inactive";

const STYLE_OPTIONS: { value: TravelStyle; label: string }[] = [
  { value: "adventure", label: "Adventure" },
  { value: "relaxation", label: "Relaxation" },
  { value: "culture", label: "Culture" },
  { value: "wildlife", label: "Wildlife" },
  { value: "spiritual", label: "Spiritual" },
];

const SEASON_OPTIONS: { value: Season; label: string }[] = [
  { value: "spring", label: "Spring" },
  { value: "summer", label: "Summer" },
  { value: "autumn", label: "Autumn" },
  { value: "winter", label: "Winter" },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: "easy", label: "Easy" },
  { value: "moderate", label: "Moderate" },
  { value: "challenging", label: "Challenging" },
];

const BUDGET_OPTIONS: { value: BudgetLevel; label: string }[] = [
  { value: "budget", label: "Budget" },
  { value: "moderate", label: "Moderate" },
  { value: "luxury", label: "Luxury" },
];

interface FormState {
  title: string;
  destinationIds: string[];
  durationDays: string;
  priceNPR: string;
  budgetLevel: BudgetLevel;
  travelStyles: TravelStyle[];
  activityLevel: ActivityLevel;
  bestSeasons: Season[];
  image: string;
  summary: string;
  groupSize: string;
  inclusions: string[];
  exclusions: string[];
  itinerary: ItineraryDay[];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function emptyForm(): FormState {
  return {
    title: "",
    destinationIds: [],
    durationDays: "",
    priceNPR: "",
    budgetLevel: "moderate",
    travelStyles: [],
    activityLevel: "easy",
    bestSeasons: [],
    image: "",
    summary: "",
    groupSize: "",
    inclusions: [],
    exclusions: [],
    itinerary: [],
  };
}

function toForm(p: AdminPackage): FormState {
  return {
    title: p.title,
    destinationIds: p.destinationIds,
    durationDays: String(p.durationDays),
    priceNPR: String(p.priceNPR),
    budgetLevel: p.budgetLevel,
    travelStyles: p.travelStyles,
    activityLevel: p.activityLevel,
    bestSeasons: p.bestSeasons,
    image: p.image,
    summary: p.summary,
    groupSize: p.groupSize,
    inclusions: p.inclusions,
    exclusions: p.exclusions,
    itinerary: p.itinerary,
  };
}

function validate(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.title.trim()) errors.title = "Title is required.";
  if (form.destinationIds.length === 0) errors.destinationIds = "Choose at least one destination.";
  const days = Number(form.durationDays);
  if (!form.durationDays || !Number.isFinite(days) || days <= 0) errors.durationDays = "Enter a valid number of days.";
  const price = Number(form.priceNPR);
  if (!form.priceNPR || !Number.isFinite(price) || price <= 0) errors.priceNPR = "Enter a valid price per person.";
  if (form.travelStyles.length === 0) errors.travelStyles = "Choose at least one travel style.";
  if (form.bestSeasons.length === 0) errors.bestSeasons = "Choose at least one season.";
  if (!form.image.trim()) errors.image = "Image URL is required.";
  if (!form.summary.trim()) errors.summary = "Summary is required.";
  if (!form.groupSize.trim()) errors.groupSize = "Group size is required.";
  if (form.inclusions.filter((i) => i.trim()).length === 0) errors.inclusions = "Add at least one inclusion.";
  if (form.itinerary.length === 0) errors.itinerary = "Add at least one itinerary day.";
  if (form.itinerary.some((d) => !d.title.trim() || !d.description.trim())) {
    errors.itinerary = "Every itinerary day needs a title and description.";
  }
  return errors;
}

export default function AdminPackages() {
  const { showToast } = useToast();
  const [packages, setPackages] = useState<AdminPackage[] | null>(null);
  const [destinations, setDestinations] = useState<AdminDestination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterValue>("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<AdminPackage | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([getPackages(), getDestinations()])
      .then(([pkgRes, destRes]) => {
        setPackages(pkgRes.packages);
        setDestinations(destRes.destinations);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load packages."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const destinationName = (id: string) => destinations.find((d) => d.id === id)?.name ?? id;

  const filtered = useMemo(() => {
    if (!packages) return [];
    return packages.filter((p) => {
      const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === "all" || (filter === "active" ? p.isActive : !p.isActive);
      return matchesSearch && matchesFilter;
    });
  }, [packages, search, filter]);

  const counts = useMemo(() => {
    const all = packages?.length ?? 0;
    const active = packages?.filter((p) => p.isActive).length ?? 0;
    return { all, active, inactive: all - active };
  }, [packages]);

  const errors = validate(form);
  const isValid = Object.keys(errors).length === 0;

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setTouched(false);
    setDrawerOpen(true);
  };

  const openEdit = (p: AdminPackage) => {
    setEditingId(p.id);
    setForm(toForm(p));
    setTouched(false);
    setDrawerOpen(true);
  };

  const addItineraryDay = () => {
    setForm((f) => ({
      ...f,
      itinerary: [...f.itinerary, { day: f.itinerary.length + 1, title: "", description: "" }],
    }));
  };

  const updateItineraryDay = (index: number, patch: Partial<ItineraryDay>) => {
    setForm((f) => ({
      ...f,
      itinerary: f.itinerary.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    }));
  };

  const removeItineraryDay = (index: number) => {
    setForm((f) => ({
      ...f,
      itinerary: f.itinerary.filter((_, i) => i !== index).map((d, i) => ({ ...d, day: i + 1 })),
    }));
  };

  const moveItineraryDay = (index: number, direction: -1 | 1) => {
    setForm((f) => {
      const next = [...f.itinerary];
      const target = index + direction;
      if (target < 0 || target >= next.length) return f;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...f, itinerary: next.map((d, i) => ({ ...d, day: i + 1 })) };
    });
  };

  const handleSave = async () => {
    setTouched(true);
    if (!isValid) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        destinationIds: form.destinationIds,
        durationDays: Number(form.durationDays),
        priceNPR: Number(form.priceNPR),
        budgetLevel: form.budgetLevel,
        travelStyles: form.travelStyles,
        activityLevel: form.activityLevel,
        bestSeasons: form.bestSeasons,
        image: form.image.trim(),
        summary: form.summary.trim(),
        groupSize: form.groupSize.trim(),
        inclusions: form.inclusions.filter((i) => i.trim()),
        exclusions: form.exclusions.filter((i) => i.trim()),
        itinerary: form.itinerary,
        rating: editingId ? packages?.find((p) => p.id === editingId)?.rating ?? 4.5 : 4.5,
        reviewCount: editingId ? packages?.find((p) => p.id === editingId)?.reviewCount ?? 0 : 0,
      };
      if (editingId) {
        const updated = await updatePackage(editingId, payload);
        setPackages((prev) => prev?.map((p) => (p.id === editingId ? updated : p)) ?? prev);
        showToast("Package updated.");
      } else {
        const created = await createPackage({ ...payload, id: slugify(form.title) });
        setPackages((prev) => (prev ? [created, ...prev] : [created]));
        showToast("Package created.");
      }
      setDrawerOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save the package.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!confirmTarget) return;
    setConfirmLoading(true);
    try {
      const updated = await setPackageActive(confirmTarget.id, !confirmTarget.isActive);
      setPackages((prev) => prev?.map((p) => (p.id === confirmTarget.id ? updated : p)) ?? prev);
      showToast(updated.isActive ? "Package reactivated." : "Package deactivated.");
      setConfirmTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update the package.", "error");
    } finally {
      setConfirmLoading(false);
    }
  };

  const columns: DataTableColumn<AdminPackage>[] = [
    {
      key: "image",
      header: "",
      className: "w-16",
      render: (p) => <img src={p.image} alt="" className="h-12 w-12 rounded-lg object-cover" />,
    },
    {
      key: "title",
      header: "Title",
      render: (p) => (
        <div>
          <p className="font-semibold text-slate-800">{p.title}</p>
          <p className="text-xs text-slate-400">{p.id}</p>
        </div>
      ),
    },
    {
      key: "destinations",
      header: "Destinations",
      render: (p) => <span className="text-slate-600">{p.destinationIds.map(destinationName).join(", ")}</span>,
    },
    { key: "days", header: "Days", render: (p) => <span className="text-slate-600">{p.durationDays}</span> },
    {
      key: "price",
      header: "Price / person",
      render: (p) => <span className="font-semibold text-slate-800">{formatNPR(p.priceNPR)}</span>,
    },
    {
      key: "budget",
      header: "Budget",
      render: (p) => <span className="capitalize text-slate-600">{p.budgetLevel}</span>,
    },
    {
      key: "rating",
      header: "Rating",
      render: (p) => <span className="font-semibold text-slate-700">{p.rating.toFixed(1)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (p) => <StatusBadge status={p.isActive ? "active" : "inactive"} label={p.isActive ? "Active" : "Inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (p) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(p)}
            aria-label={`Edit ${p.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmTarget(p)}
            aria-label={p.isActive ? `Deactivate ${p.title}` : `Reactivate ${p.title}`}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg border transition",
              p.isActive
                ? "border-red-200 text-red-500 hover:bg-red-50"
                : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
            )}
          >
            <Power className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Packages"
        subtitle="Manage the ready-made itineraries customers can book."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" /> Add package
          </button>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search packages..." />
        <FilterTabs
          tabs={[
            { value: "all", label: "All", count: counts.all },
            { value: "active", label: "Active", count: counts.active },
            { value: "inactive", label: "Inactive", count: counts.inactive },
          ]}
          active={filter}
          onChange={setFilter}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !loading && filtered.length === 0 ? (
          <EmptyState title="No packages found" description="Try a different search or filter, or add a new package." />
        ) : (
          <DataTable columns={columns} rows={filtered} rowKey={(p) => p.id} loading={loading} minWidthClassName="min-w-220" />
        )}
      </div>

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? "Edit package" : "Add package"}
        footer={
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || (touched && !isValid)}
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save package"}
            </button>
          </div>
        }
      >
        <div className="space-y-5">
          <FormField label="Title" htmlFor="pkg-title" required error={touched ? errors.title : undefined}>
            <input
              id="pkg-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className={touched && errors.title ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Slug / ID" htmlFor="pkg-id" hint="Generated automatically from the title.">
            <input
              id="pkg-id"
              value={editingId ?? slugify(form.title)}
              readOnly
              className={cn(inputClassName, "bg-slate-50 text-slate-400")}
            />
          </FormField>

          <div>
            <p className="mb-1.5 text-sm font-semibold text-slate-700">
              Destinations <span className="text-red-500">*</span>
            </p>
            <ChipSelect
              options={destinations.map((d) => ({ value: d.id, label: d.name }))}
              value={form.destinationIds}
              onChange={(destinationIds) => setForm((f) => ({ ...f, destinationIds }))}
              label="Destinations"
            />
            {touched && errors.destinationIds && <p className="mt-1 text-xs font-semibold text-red-600">{errors.destinationIds}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Duration (days)" htmlFor="pkg-days" required error={touched ? errors.durationDays : undefined}>
              <input
                id="pkg-days"
                type="number"
                min={1}
                value={form.durationDays}
                onChange={(e) => setForm((f) => ({ ...f, durationDays: e.target.value }))}
                className={touched && errors.durationDays ? inputErrorClassName : inputClassName}
              />
            </FormField>
            <FormField label="Price per person (NPR)" htmlFor="pkg-price" required error={touched ? errors.priceNPR : undefined}>
              <input
                id="pkg-price"
                type="number"
                min={0}
                value={form.priceNPR}
                onChange={(e) => setForm((f) => ({ ...f, priceNPR: e.target.value }))}
                className={touched && errors.priceNPR ? inputErrorClassName : inputClassName}
              />
            </FormField>
          </div>

          <FormField label="Budget level" htmlFor="pkg-budget">
            <select
              id="pkg-budget"
              value={form.budgetLevel}
              onChange={(e) => setForm((f) => ({ ...f, budgetLevel: e.target.value as BudgetLevel }))}
              className={inputClassName}
            >
              {BUDGET_OPTIONS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </FormField>

          <div>
            <p className="mb-1.5 text-sm font-semibold text-slate-700">
              Travel styles <span className="text-red-500">*</span>
            </p>
            <ChipSelect
              options={STYLE_OPTIONS}
              value={form.travelStyles}
              onChange={(travelStyles) => setForm((f) => ({ ...f, travelStyles }))}
              label="Travel styles"
            />
            {touched && errors.travelStyles && <p className="mt-1 text-xs font-semibold text-red-600">{errors.travelStyles}</p>}
          </div>

          <FormField label="Activity level" htmlFor="pkg-activity">
            <select
              id="pkg-activity"
              value={form.activityLevel}
              onChange={(e) => setForm((f) => ({ ...f, activityLevel: e.target.value as ActivityLevel }))}
              className={inputClassName}
            >
              {ACTIVITY_OPTIONS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </FormField>

          <div>
            <p className="mb-1.5 text-sm font-semibold text-slate-700">
              Best seasons <span className="text-red-500">*</span>
            </p>
            <ChipSelect
              options={SEASON_OPTIONS}
              value={form.bestSeasons}
              onChange={(bestSeasons) => setForm((f) => ({ ...f, bestSeasons }))}
              label="Best seasons"
            />
            {touched && errors.bestSeasons && <p className="mt-1 text-xs font-semibold text-red-600">{errors.bestSeasons}</p>}
          </div>

          <FormField label="Image URL" htmlFor="pkg-image" required error={touched ? errors.image : undefined}>
            <input
              id="pkg-image"
              value={form.image}
              onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
              placeholder="/images/destinations/example.jpg"
              className={touched && errors.image ? inputErrorClassName : inputClassName}
            />
          </FormField>
          {form.image && (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 p-3">
              <ImageIcon className="h-4 w-4 shrink-0 text-slate-400" />
              <img
                src={form.image}
                alt="Preview"
                className="h-16 w-16 rounded-lg object-cover"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
              <p className="text-xs text-slate-400">Live preview</p>
            </div>
          )}

          <FormField label="Summary" htmlFor="pkg-summary" required error={touched ? errors.summary : undefined}>
            <textarea
              id="pkg-summary"
              rows={3}
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              className={touched && errors.summary ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Group size" htmlFor="pkg-group" required error={touched ? errors.groupSize : undefined}>
            <input
              id="pkg-group"
              value={form.groupSize}
              onChange={(e) => setForm((f) => ({ ...f, groupSize: e.target.value }))}
              placeholder="e.g. 2-12 people"
              className={touched && errors.groupSize ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <div>
            <StringListEditor
              label="Inclusions"
              items={form.inclusions}
              onChange={(inclusions) => setForm((f) => ({ ...f, inclusions }))}
              placeholder="e.g. Daily breakfast"
            />
            {touched && errors.inclusions && <p className="mt-1 text-xs font-semibold text-red-600">{errors.inclusions}</p>}
          </div>

          <StringListEditor
            label="Exclusions"
            items={form.exclusions}
            onChange={(exclusions) => setForm((f) => ({ ...f, exclusions }))}
            placeholder="e.g. International flights"
          />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">
                Itinerary <span className="text-red-500">*</span>
              </p>
              <button
                type="button"
                onClick={addItineraryDay}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-teal-700 hover:bg-teal-50"
              >
                <Plus className="h-3.5 w-3.5" /> Add day
              </button>
            </div>
            <div className="space-y-3">
              {form.itinerary.map((day, index) => (
                <div key={index} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                      {day.day}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveItineraryDay(index, -1)}
                        disabled={index === 0}
                        aria-label="Move day up"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItineraryDay(index, 1)}
                        disabled={index === form.itinerary.length - 1}
                        aria-label="Move day down"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItineraryDay(index)}
                        aria-label="Remove day"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    value={day.title}
                    onChange={(e) => updateItineraryDay(index, { title: e.target.value })}
                    placeholder="Day title"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <textarea
                    value={day.description}
                    onChange={(e) => updateItineraryDay(index, { description: e.target.value })}
                    placeholder="Day description"
                    rows={2}
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              ))}
              {form.itinerary.length === 0 && <p className="text-xs text-slate-400">No itinerary days yet.</p>}
            </div>
            {touched && errors.itinerary && <p className="mt-1 text-xs font-semibold text-red-600">{errors.itinerary}</p>}
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleToggleActive}
        title={confirmTarget?.isActive ? "Deactivate package?" : "Reactivate package?"}
        description={
          confirmTarget?.isActive
            ? "This hides the package from customers but keeps all booking history intact. You can reactivate it at any time. Packages are never deleted."
            : "This will make the package bookable by customers again."
        }
        confirmLabel={confirmTarget?.isActive ? "Deactivate" : "Reactivate"}
        tone={confirmTarget?.isActive ? "danger" : "primary"}
        loading={confirmLoading}
      />
    </div>
  );
}
