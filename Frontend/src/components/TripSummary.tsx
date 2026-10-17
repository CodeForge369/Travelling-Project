import { MapPin, Wallet } from "lucide-react";
import type { Destination } from "../types/travel";
import type { PlanActivity } from "../data/destinationActivities";
import { estimateCost, type DestinationTripPrefs } from "../services/destinationPlanner";
import { formatNPR } from "../utils/currency";

interface TripSummaryProps {
  destination: Destination;
  prefs: DestinationTripPrefs;
  activities: PlanActivity[];
  onEdit: (step: number) => void;
}

const TRIP_TYPE_LABEL: Record<string, string> = {
  solo: "🧍 Solo",
  couple: "💑 Couple",
  family: "👨‍👩‍👧 Family",
  friends: "👯 Friends",
};

function Row({ label, value, step, onEdit }: { label: string; value: string | null; step: number; onEdit: (s: number) => void }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 text-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
        <p className={value ? "mt-0.5 font-semibold capitalize text-slate-800" : "mt-0.5 italic text-slate-400"}>
          {value ?? "Not chosen yet"}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onEdit(step)}
        className="shrink-0 text-xs font-semibold text-teal-600 hover:text-teal-800"
      >
        Edit
      </button>
    </div>
  );
}

export default function TripSummary({ destination, prefs, activities, onEdit }: TripSummaryProps) {
  const costs = estimateCost(destination.id, prefs, activities);
  const ready = prefs.budgetLevel !== null;

  return (
    <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="relative h-28">
        <img src={destination.image} alt={destination.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 to-transparent" />
        <div className="absolute bottom-3 left-4 right-4">
          <p className="flex items-center gap-1 text-xs font-medium text-teal-300">
            <MapPin className="h-3.5 w-3.5" /> {destination.region}
          </p>
          <h3 className="text-lg font-extrabold text-white">Your {destination.name} Trip</h3>
        </div>
      </div>

      <div className="divide-y divide-slate-100 px-5">
        <Row label="Duration" value={`${prefs.durationDays} days · ${prefs.travelers} traveler${prefs.travelers > 1 ? "s" : ""}`} step={1} onEdit={onEdit} />
        <Row label="Trip type" value={prefs.tripType ? TRIP_TYPE_LABEL[prefs.tripType] : null} step={1} onEdit={onEdit} />
        <Row label="Budget · Pace" value={prefs.budgetLevel && prefs.activityLevel ? `${prefs.budgetLevel} · ${prefs.activityLevel}` : null} step={2} onEdit={onEdit} />
        <Row label="Season" value={prefs.season} step={3} onEdit={onEdit} />
        <div className="py-2.5 text-sm">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Activities ({activities.length})
            </p>
            <button type="button" onClick={() => onEdit(3)} className="text-xs font-semibold text-teal-600 hover:text-teal-800">
              Edit
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="mt-0.5 italic text-slate-400">Not chosen yet</p>
          ) : (
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {activities.map((a) => (
                <li key={a.id} className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700">
                  {a.emoji} {a.name.split(" & ")[0]}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50 px-5 py-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
          <Wallet className="h-3.5 w-3.5" /> Estimated cost
        </p>
        {ready ? (
          <>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatNPR(costs.total)}</p>
            <p className="text-xs text-slate-500">≈ {formatNPR(costs.perPerson)} per person · updates as you choose</p>
          </>
        ) : (
          <p className="mt-1 text-sm text-slate-400">Pick a budget level to see an estimate.</p>
        )}
      </div>
    </aside>
  );
}
