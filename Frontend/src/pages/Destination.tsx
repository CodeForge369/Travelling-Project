import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import SectionHeader from "../components/SectionHeader";
import DestinationCard from "../components/DestinationCard";
import CatalogStatus from "../components/CatalogStatus";
import { useCatalog } from "../context/CatalogContext";
import type { TravelStyle } from "../types/travel";
import { cn } from "../utils/cn";

const STYLES: { value: TravelStyle | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "adventure", label: "Adventure" },
  { value: "culture", label: "Culture" },
  { value: "relaxation", label: "Relaxation" },
  { value: "wildlife", label: "Wildlife" },
  { value: "spiritual", label: "Spiritual" },
];

export default function Destinations() {
  const { destinations, status, error, retry } = useCatalog();
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState<TravelStyle | "all">("all");

  const filtered = useMemo(() => {
    return destinations.filter((d) => {
      const matchesQuery =
        d.name.toLowerCase().includes(query.toLowerCase()) || d.region.toLowerCase().includes(query.toLowerCase());
      const matchesStyle = style === "all" || d.tags.includes(style);
      return matchesQuery && matchesStyle;
    });
  }, [destinations, query, style]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
      <SectionHeader
        eyebrow="Explore Nepal"
        title="All Destinations"
        description="From soaring Himalayan peaks to serene lakeside towns and sacred pilgrimage sites — discover every corner of Nepal."
      />

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search destinations..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-11 pr-4 text-sm shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <button
              key={s.value}
              onClick={() => setStyle(s.value)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition",
                style === s.value ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {status !== "ready" ? (
        <CatalogStatus status={status} error={error} onRetry={retry} compact label="Loading destinations..." />
      ) : filtered.length === 0 ? (
        <div className="mt-16 text-center text-slate-500">No destinations match your search.</div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => (
            <DestinationCard key={d.id} destination={d} />
          ))}
        </div>
      )}
    </div>
  );
}
