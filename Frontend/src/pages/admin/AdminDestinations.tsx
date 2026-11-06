import { useEffect, useMemo, useState } from "react";
import { Image as ImageIcon, Pencil, Plus, Power } from "lucide-react";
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
import { createDestination, getDestinations, setDestinationActive, updateDestination } from "../../services/adminData";
import type { AdminDestination } from "../../types/admin";
import type { ActivityLevel, Season, TravelStyle } from "../../types/travel";
import { cn } from "../../utils/cn";

type FilterValue = "all" | "active" | "inactive";

const TAG_OPTIONS: { value: TravelStyle; label: string }[] = [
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

interface FormState {
  id: string;
  name: string;
  region: string;
  tagline: string;
  description: string;
  image: string;
  altitude: string;
  activityLevel: ActivityLevel;
  tags: TravelStyle[];
  bestSeasons: Season[];
  highlights: string[];
  temps: Record<Season, { low: string; high: string }>;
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
    id: "",
    name: "",
    region: "",
    tagline: "",
    description: "",
    image: "",
    altitude: "",
    activityLevel: "easy",
    tags: [],
    bestSeasons: [],
    highlights: [],
    temps: {
      spring: { low: "", high: "" },
      summer: { low: "", high: "" },
      autumn: { low: "", high: "" },
      winter: { low: "", high: "" },
    },
  };
}

function toForm(d: AdminDestination): FormState {
  const temps: Record<Season, { low: string; high: string }> = {
    spring: { low: "", high: "" },
    summer: { low: "", high: "" },
    autumn: { low: "", high: "" },
    winter: { low: "", high: "" },
  };
  for (const t of d.averageTempC) {
    temps[t.season] = { low: String(t.low), high: String(t.high) };
  }
  return {
    id: d.id,
    name: d.name,
    region: d.region,
    tagline: d.tagline,
    description: d.description,
    image: d.image,
    altitude: d.altitude,
    activityLevel: d.activityLevel,
    tags: d.tags,
    bestSeasons: d.bestSeasons,
    highlights: d.highlights,
    temps,
  };
}

function validate(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "Name is required.";
  if (!form.region.trim()) errors.region = "Region is required.";
  if (!form.tagline.trim()) errors.tagline = "Tagline is required.";
  if (!form.description.trim()) errors.description = "Description is required.";
  if (!form.image.trim()) errors.image = "Image URL is required.";
  if (!form.altitude.trim()) errors.altitude = "Altitude is required.";
  if (form.tags.length === 0) errors.tags = "Choose at least one tag.";
  if (form.bestSeasons.length === 0) errors.bestSeasons = "Choose at least one season.";
  if (form.highlights.filter((h) => h.trim()).length === 0) errors.highlights = "Add at least one highlight.";
  for (const season of ["spring", "summer", "autumn", "winter"] as Season[]) {
    const t = form.temps[season];
    if (t.low.trim() === "" || t.high.trim() === "") {
      errors.temps = "Enter low and high temperatures for every season.";
    } else if (Number(t.low) > Number(t.high)) {
      errors.temps = "Low temperature must not exceed the high temperature.";
    }
  }
  return errors;
}

export default function AdminDestinations() {
  const { showToast } = useToast();
  const [destinations, setDestinations] = useState<AdminDestination[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterValue>("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<AdminDestination | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const load = () => {
    setLoading(true);
    setError("");
    getDestinations()
      .then((res) => setDestinations(res.destinations))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load destinations."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!destinations) return [];
    return destinations.filter((d) => {
      const matchesSearch =
        d.name.toLowerCase().includes(search.toLowerCase()) || d.region.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === "all" || (filter === "active" ? d.isActive : !d.isActive);
      return matchesSearch && matchesFilter;
    });
  }, [destinations, search, filter]);

  const counts = useMemo(() => {
    const all = destinations?.length ?? 0;
    const active = destinations?.filter((d) => d.isActive).length ?? 0;
    return { all, active, inactive: all - active };
  }, [destinations]);

  const errors = validate(form);
  const isValid = Object.keys(errors).length === 0;

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setTouched(false);
    setDrawerOpen(true);
  };

  const openEdit = (d: AdminDestination) => {
    setEditingId(d.id);
    setForm(toForm(d));
    setTouched(false);
    setDrawerOpen(true);
  };

  const handleSave = async () => {
    setTouched(true);
    if (!isValid) return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        region: form.region.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        image: form.image.trim(),
        altitude: form.altitude.trim(),
        activityLevel: form.activityLevel,
        tags: form.tags,
        bestSeasons: form.bestSeasons,
        highlights: form.highlights.filter((h) => h.trim()),
        averageTempC: (["spring", "summer", "autumn", "winter"] as Season[]).map((season) => ({
          season,
          low: Number(form.temps[season].low),
          high: Number(form.temps[season].high),
        })),
        rating: editingId ? destinations?.find((d) => d.id === editingId)?.rating ?? 4.5 : 4.5,
      };
      if (editingId) {
        const updated = await updateDestination(editingId, payload);
        setDestinations((prev) => prev?.map((d) => (d.id === editingId ? updated : d)) ?? prev);
        showToast("Destination updated.");
      } else {
        const created = await createDestination({ ...payload, id: slugify(form.name) });
        setDestinations((prev) => (prev ? [created, ...prev] : [created]));
        showToast("Destination created.");
      }
      setDrawerOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save the destination.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!confirmTarget) return;
    setConfirmLoading(true);
    try {
      const updated = await setDestinationActive(confirmTarget.id, !confirmTarget.isActive);
      setDestinations((prev) => prev?.map((d) => (d.id === confirmTarget.id ? updated : d)) ?? prev);
      showToast(updated.isActive ? "Destination reactivated." : "Destination deactivated.");
      setConfirmTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update the destination.", "error");
    } finally {
      setConfirmLoading(false);
    }
  };

  const columns: DataTableColumn<AdminDestination>[] = [
    {
      key: "image",
      header: "",
      className: "w-16",
      render: (d) => <img src={d.image} alt="" className="h-12 w-12 rounded-lg object-cover" />,
    },
    {
      key: "name",
      header: "Name",
      render: (d) => (
        <div>
          <p className="font-semibold text-slate-800">{d.name}</p>
          <p className="text-xs text-slate-400">{d.id}</p>
        </div>
      ),
    },
    { key: "region", header: "Region", render: (d) => <span className="text-slate-600">{d.region}</span> },
    {
      key: "activity",
      header: "Activity",
      render: (d) => <span className="capitalize text-slate-600">{d.activityLevel}</span>,
    },
    {
      key: "rating",
      header: "Rating",
      render: (d) => <span className="font-semibold text-slate-700">{d.rating.toFixed(1)}</span>,
    },
    {
      key: "tags",
      header: "Tags",
      render: (d) => (
        <div className="flex flex-wrap gap-1">
          {d.tags.map((t) => (
            <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-600">
              {t}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (d) => <StatusBadge status={d.isActive ? "active" : "inactive"} label={d.isActive ? "Active" : "Inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (d) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEdit(d)}
            aria-label={`Edit ${d.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmTarget(d)}
            aria-label={d.isActive ? `Deactivate ${d.name}` : `Reactivate ${d.name}`}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg border transition",
              d.isActive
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
        title="Destinations"
        subtitle="Manage the regions travelers can explore on GhumGham."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" /> Add destination
          </button>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name or region..." />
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
          <EmptyState
            title="No destinations found"
            description="Try a different search or filter, or add a new destination."
          />
        ) : (
          <DataTable columns={columns} rows={filtered} rowKey={(d) => d.id} loading={loading} />
        )}
      </div>

      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? "Edit destination" : "Add destination"}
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
              {saving ? "Saving..." : "Save destination"}
            </button>
          </div>
        }
      >
        <div className="space-y-5">
          <FormField label="Name" htmlFor="dest-name" required error={touched ? errors.name : undefined}>
            <input
              id="dest-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className={touched && errors.name ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Slug / ID" htmlFor="dest-id" hint="Generated automatically from the name.">
            <input
              id="dest-id"
              value={editingId ?? slugify(form.name)}
              readOnly
              className={cn(inputClassName, "bg-slate-50 text-slate-400")}
            />
          </FormField>

          <FormField label="Region" htmlFor="dest-region" required error={touched ? errors.region : undefined}>
            <input
              id="dest-region"
              value={form.region}
              onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
              className={touched && errors.region ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Tagline" htmlFor="dest-tagline" required error={touched ? errors.tagline : undefined}>
            <input
              id="dest-tagline"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
              className={touched && errors.tagline ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Description" htmlFor="dest-desc" required error={touched ? errors.description : undefined}>
            <textarea
              id="dest-desc"
              rows={4}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className={touched && errors.description ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Image URL" htmlFor="dest-image" required error={touched ? errors.image : undefined}>
            <input
              id="dest-image"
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

          <FormField label="Altitude" htmlFor="dest-altitude" required error={touched ? errors.altitude : undefined}>
            <input
              id="dest-altitude"
              value={form.altitude}
              onChange={(e) => setForm((f) => ({ ...f, altitude: e.target.value }))}
              placeholder="e.g. 1,400 m"
              className={touched && errors.altitude ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Activity level" htmlFor="dest-activity">
            <select
              id="dest-activity"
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
              Tags <span className="text-red-500">*</span>
            </p>
            <ChipSelect options={TAG_OPTIONS} value={form.tags} onChange={(tags) => setForm((f) => ({ ...f, tags }))} label="Tags" />
            {touched && errors.tags && <p className="mt-1 text-xs font-semibold text-red-600">{errors.tags}</p>}
          </div>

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

          <div>
            <StringListEditor
              label="Highlights"
              items={form.highlights}
              onChange={(highlights) => setForm((f) => ({ ...f, highlights }))}
              placeholder="e.g. Durbar Square"
            />
            {touched && errors.highlights && <p className="mt-1 text-xs font-semibold text-red-600">{errors.highlights}</p>}
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">
              Average temperature (°C) <span className="text-red-500">*</span>
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(["spring", "summer", "autumn", "winter"] as Season[]).map((season) => (
                <div key={season} className="rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 text-xs font-bold capitalize text-slate-500">{season}</p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      aria-label={`${season} low temperature`}
                      value={form.temps[season].low}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          temps: { ...f.temps, [season]: { ...f.temps[season], low: e.target.value } },
                        }))
                      }
                      placeholder="Low"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                    <span className="text-slate-400">-</span>
                    <input
                      type="number"
                      aria-label={`${season} high temperature`}
                      value={form.temps[season].high}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          temps: { ...f.temps, [season]: { ...f.temps[season], high: e.target.value } },
                        }))
                      }
                      placeholder="High"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
            {touched && errors.temps && <p className="mt-1 text-xs font-semibold text-red-600">{errors.temps}</p>}
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleToggleActive}
        title={confirmTarget?.isActive ? "Deactivate destination?" : "Reactivate destination?"}
        description={
          confirmTarget?.isActive
            ? "This hides the destination from customers but keeps all booking history intact. You can reactivate it at any time. Destinations are never deleted."
            : "This will make the destination visible to customers again."
        }
        confirmLabel={confirmTarget?.isActive ? "Deactivate" : "Reactivate"}
        tone={confirmTarget?.isActive ? "danger" : "primary"}
        loading={confirmLoading}
      />
    </div>
  );
}
