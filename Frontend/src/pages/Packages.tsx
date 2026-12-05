import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import SectionHeader from "../components/SectionHeader";
import PackageCard from "../components/PackageCard";
import CatalogStatus from "../components/CatalogStatus";
import { useCatalog } from "../context/CatalogContext";
import type { BudgetLevel } from "../types/travel";
import { cn } from "../utils/cn";

const BUDGETS: { value: BudgetLevel | "all"; label: string }[] = [
  { value: "all", label: "All Budgets" },
  { value: "budget", label: "Budget" },
  { value: "moderate", label: "Moderate" },
  { value: "luxury", label: "Luxury" },
];

const SORTS = [
  { value: "popular", label: "Most Popular" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "duration", label: "Duration" },
];

export default function Packages() {
  const { packages, status, error, retry, getDestinationById } = useCatalog();
  const [query, setQuery] = useState("");
  const [budget, setBudget] = useState<BudgetLevel | "all">("all");
  const [sort, setSort] = useState("popular");
  const [searchParams] = useSearchParams();
  const destinationId = searchParams.get("destination");
  const destination = destinationId ? getDestinationById(destinationId) : undefined;

  const filtered = useMemo(() => {
    let list = packages.filter((p) => {
      const matchesQuery = p.title.toLowerCase().includes(query.toLowerCase());
      const matchesBudget = budget === "all" || p.budgetLevel === budget;
      const matchesDestination = !destination || p.destinationIds.includes(destination.id);
      return matchesQuery && matchesBudget && matchesDestination;
    });

    list = [...list].sort((a, b) => {
      if (sort === "price-low") return a.priceNPR - b.priceNPR;
      if (sort === "price-high") return b.priceNPR - a.priceNPR;
      if (sort === "duration") return a.durationDays - b.durationDays;
      return b.reviewCount - a.reviewCount;
    });

    return list;
  }, [packages, query, budget, sort, destination]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
      <SectionHeader
        eyebrow="Ready-Made Itineraries"
        title="Travel Packages"
        description="Fully planned trips across Nepal — transparent pricing in Nepalese Rupees (NPR), no hidden costs."
      />

      {destination && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-teal-50 px-5 py-3">
          <p className="text-sm font-semibold text-teal-800">
            Showing ready-made packages for {destination.name}
          </p>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link to={`/plan-trip/${destination.id}`} className="text-teal-700 hover:underline">
              Back to my {destination.name} plan
            </Link>
            <Link to="/packages" className="flex items-center gap-1 text-slate-500 hover:text-slate-800">
              <X className="h-4 w-4" /> Show all packages
            </Link>
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search packages..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-11 pr-4 text-sm shadow-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-2">
            {BUDGETS.map((b) => (
              <button
                key={b.value}
                onClick={() => setBudget(b.value)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold transition",
                  budget === b.value ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {b.label}
              </button>
            ))}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {status !== "ready" ? (
        <CatalogStatus status={status} error={error} onRetry={retry} compact label="Loading packages..." />
      ) : filtered.length === 0 ? (
        <div className="mt-16 text-center text-slate-500">No packages match your filters.</div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <PackageCard key={p.id} pkg={p} />
          ))}
        </div>
      )}
    </div>
  );
}
