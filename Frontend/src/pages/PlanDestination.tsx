import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Flower2,
  Leaf,
  Loader2,
  MapPin,
  Mountain,
  CloudSnow,
  Snowflake,
  Star,
  Sun,
  Zap,
} from "lucide-react";
import ProgressIndicator from "../components/ProgressIndicator";
import TripSummary from "../components/TripSummary";
import PlanResult from "../components/PlanResult";
import { useTrip } from "../context/TripContext";
import CatalogStatus from "../components/CatalogStatus";
import { useCatalog } from "../context/CatalogContext";
import { getActivitiesForDestination } from "../data/destinationActivities";
import {
  BUDGET_TIERS,
  DEFAULT_DESTINATION_PREFS,
  dailyCostPerPerson,
  estimateCost,
  generatePlan,
  getActivityFlags,
  prefsFromTravelerPreferences,
  suggestActivityIds,
  travelerPrefsFromPlanner,
  type DestinationTripPrefs,
  type GeneratedPlan,
  type TripType,
} from "../services/destinationPlanner";
import type { ActivityLevel, BudgetLevel, Destination, Season, TravelPackage, TravelStyle, TravelerPreferences } from "../types/travel";
import { formatNPR } from "../utils/currency";
import { cn } from "../utils/cn";

const STEPS = ["Trip Basics", "Budget & Pace", "Season & Activities", "Review"];

const TRIP_TYPES: { value: TripType; label: string; emoji: string; hint: string }[] = [
  { value: "solo", label: "Solo", emoji: "🧍", hint: "Just me" },
  { value: "couple", label: "Couple", emoji: "💑", hint: "Two of us" },
  { value: "family", label: "Family", emoji: "👨‍👩‍👧", hint: "With kids" },
  { value: "friends", label: "Friends", emoji: "👯", hint: "A group" },
];

const BUDGET_META: Record<BudgetLevel, { label: string; emoji: string; perks: string[] }> = {
  budget: { label: "Budget", emoji: "🎒", perks: ["Guesthouses & hostels", "Local dal bhat meals", "Shared transport"] },
  moderate: { label: "Moderate", emoji: "🏨", perks: ["3-star hotels", "Mix of local & western food", "Private transport"] },
  luxury: { label: "Luxury", emoji: "💎", perks: ["Premium resorts", "Fine dining", "Private vehicles & concierge"] },
};

const PACE_META: { value: ActivityLevel; label: string; emoji: string; tagline: string; perDay: string; icon: typeof Sun }[] = [
  { value: "easy", label: "Easy", emoji: "🚶", tagline: "Relaxed pace", perDay: "About 2 activities a day", icon: Sun },
  { value: "moderate", label: "Moderate", emoji: "🥾", tagline: "Active but balanced", perDay: "Up to 3 activities a day", icon: Zap },
  { value: "challenging", label: "Challenging", emoji: "🧗", tagline: "Packed & demanding", perDay: "Up to 3, including tough ones", icon: Flame },
];

const SEASONS: { value: Season; label: string; months: string; icon: typeof Sun }[] = [
  { value: "spring", label: "Spring", months: "Mar–May", icon: Flower2 },
  { value: "summer", label: "Summer", months: "Jun–Aug", icon: Leaf },
  { value: "autumn", label: "Autumn", months: "Sep–Nov", icon: CloudSnow },
  { value: "winter", label: "Winter", months: "Dec–Feb", icon: Snowflake },
];

const CATEGORY_FILTERS: (TravelStyle | "all")[] = ["all", "adventure", "relaxation", "culture", "spiritual", "wildlife"];

/** Outer component: reads the destination from the URL and renders the planner or a "not found" state. */
export default function PlanDestinationTrip() {
  const { destinationId } = useParams();
  const { status, error, retry, getDestinationById } = useCatalog();
  const destination = destinationId ? getDestinationById(destinationId) : undefined;

  if (status !== "ready") {
    return <CatalogStatus status={status} error={error} onRetry={retry} label="Loading trip planner..." />;
  }

  if (!destination) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Destination not found</h1>
        <p className="mt-2 text-slate-500">We could not find that destination to plan a trip for.</p>
        <Link to="/destinations" className="mt-4 inline-block text-teal-700 hover:underline">
          Browse destinations
        </Link>
      </div>
    );
  }

  // key resets the wizard if the user switches destination
  return <Planner key={destination.id} destination={destination} />;
}

function Stepper({
  value,
  min,
  max,
  onChange,
  unit,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  unit: string;
}) {
  const btn =
    "flex h-11 w-11 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-xl font-bold text-slate-600 shadow-sm transition hover:border-teal-400 hover:text-teal-600 disabled:cursor-not-allowed disabled:opacity-30";
  return (
    <div className="flex items-center justify-between gap-4">
      <button type="button" aria-label={`Decrease ${unit}`} className={btn} disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <div className="text-center">
        <span className="text-5xl font-extrabold text-teal-600">{value}</span>
        <p className="text-xs font-semibold text-slate-400">{unit}</p>
      </div>
      <button type="button" aria-label={`Increase ${unit}`} className={btn} disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}

/* ---- Remember the user's answers so nothing is lost when they leave and come back ---- */

const storageKey = (destinationId: string) => `ghumgham:plan:${destinationId}`;

interface SavedPlan {
  prefs: DestinationTripPrefs;
  generated: boolean;
}

function loadSaved(destinationId: string): SavedPlan | null {
  try {
    const raw = sessionStorage.getItem(storageKey(destinationId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedPlan;
    if (typeof parsed?.prefs?.durationDays !== "number" || !Array.isArray(parsed.prefs.activityIds)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function savePlan(destinationId: string, data: SavedPlan): void {
  try {
    sessionStorage.setItem(storageKey(destinationId), JSON.stringify(data));
  } catch {
    /* storage unavailable (private mode / quota): the planner still works, it just will not remember */
  }
}

function clearSaved(destinationId: string): void {
  try {
    sessionStorage.removeItem(storageKey(destinationId));
  } catch {
    /* ignore */
  }
}

/** The first wizard step that still needs an answer (4 = everything is filled in) */
function firstIncompleteStep(p: DestinationTripPrefs): number {
  if (!p.tripType) return 1;
  if (!p.budgetLevel || !p.activityLevel) return 2;
  if (!p.season || p.activityIds.length === 0) return 3;
  return 4;
}

type PrefSource = "saved" | "buildtrip" | "fresh";

function buildInitialState(destination: Destination, trip: TravelerPreferences, packages: TravelPackage[]) {
  // 1) the user already planned this destination in this session
  const saved = loadSaved(destination.id);
  if (saved) {
    return {
      prefs: saved.prefs,
      plan: saved.generated ? generatePlan(destination, saved.prefs, packages) : null,
      step: firstIncompleteStep(saved.prefs),
      source: "saved" as PrefSource,
    };
  }
  // 2) the user answered Build My Trip, so carry those answers over
  const carried = prefsFromTravelerPreferences(destination.id, trip);
  if (carried.hasData) {
    return { prefs: carried.prefs, plan: null, step: firstIncompleteStep(carried.prefs), source: "buildtrip" as PrefSource };
  }
  // 3) nothing known yet
  return { prefs: DEFAULT_DESTINATION_PREFS, plan: null, step: 1, source: "fresh" as PrefSource };
}

function Planner({ destination }: { destination: Destination }) {
  const { preferences: tripPreferences, setPreferences: setTripPreferences } = useTrip();
  const { packages } = useCatalog();
  const [initial] = useState(() => buildInitialState(destination, tripPreferences, packages));
  const [step, setStep] = useState(initial.step);
  const [prefs, setPrefs] = useState<DestinationTripPrefs>(initial.prefs);
  const [source, setSource] = useState<PrefSource>(initial.source);
  const [filter, setFilter] = useState<TravelStyle | "all">("all");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<GeneratedPlan | null>(initial.plan);

  // keep the user's answers for this destination while they browse packages and come back
  useEffect(() => {
    savePlan(destination.id, { prefs, generated: plan !== null });
  }, [destination.id, prefs, plan]);

  const catalog = useMemo(() => getActivitiesForDestination(destination.id), [destination.id]);
  const chosenActivities = useMemo(
    () => catalog.filter((a) => prefs.activityIds.includes(a.id)),
    [catalog, prefs.activityIds]
  );
  const visibleActivities = catalog.filter((a) => filter === "all" || a.category === filter);
  const availableFilters = CATEGORY_FILTERS.filter((c) => c === "all" || catalog.some((a) => a.category === c));

  const update = (patch: Partial<DestinationTripPrefs>) => setPrefs((p) => ({ ...p, ...patch }));

  const toggleActivity = (id: string) =>
    setPrefs((p) => ({
      ...p,
      activityIds: p.activityIds.includes(id) ? p.activityIds.filter((x) => x !== id) : [...p.activityIds, id],
    }));

  const goTo = (n: number) => {
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const canProceed = () => {
    if (step === 1) return prefs.tripType !== null;
    if (step === 2) return prefs.budgetLevel !== null && prefs.activityLevel !== null;
    if (step === 3) return prefs.season !== null && prefs.activityIds.length > 0;
    return true;
  };

  const handleGenerate = async () => {
    setLoading(true);
    // TODO(api): replace with a backend call, e.g. POST /plan-destination-trip
    await new Promise((r) => setTimeout(r, 700));
    setPlan(generatePlan(destination, prefs, packages));
    // share the choices back so Build My Trip shows the same preferences
    setTripPreferences((p) => ({ ...p, ...travelerPrefsFromPlanner(prefs, chosenActivities) }));
    setLoading(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startOver = () => {
    clearSaved(destination.id);
    setPlan(null);
    setPrefs(DEFAULT_DESTINATION_PREFS);
    setSource("fresh");
    setFilter("all");
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const editFromResult = () => {
    setPlan(null);
    setStep(4);
  };

  const cost = estimateCost(destination.id, prefs, chosenActivities);

  return (
    <div>
      {/* Hero strip */}
      <div className="relative h-60 sm:h-64">
        <img src={destination.image} alt={destination.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/85 via-slate-950/30 to-slate-950/10" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-6 pb-7 lg:px-8">
          <Link
            to={`/destinations/${destination.id}`}
            className="mb-3 flex w-fit items-center gap-1 text-sm font-medium text-white/80 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to {destination.name}
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/90 px-3 py-1 text-xs font-bold text-white">
            <MapPin className="h-3.5 w-3.5" /> Planning your trip to {destination.name}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">{destination.name}</h1>
          <p className="text-slate-200">{destination.tagline}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-white">
            <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
              <Mountain className="h-3.5 w-3.5" /> {destination.altitude}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 capitalize backdrop-blur">
              <Activity className="h-3.5 w-3.5" /> {destination.activityLevel}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {destination.rating} / 5
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8">
        {plan ? (
          <PlanResult plan={plan} onEdit={editFromResult} onStartOver={startOver} />
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {/* Wizard */}
            <div className="lg:col-span-2">
              {source !== "fresh" && (
                <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-teal-900">
                    <span className="font-bold">
                      {source === "saved" ? "Welcome back." : "We kept your preferences."}
                    </span>{" "}
                    {source === "saved"
                      ? `Your ${destination.name} choices were saved. Change anything you like.`
                      : `Your answers from Build My Trip are filled in for ${destination.name}. Change anything you like.`}
                  </p>
                  <button
                    type="button"
                    onClick={startOver}
                    className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-teal-700 ring-1 ring-teal-300 transition hover:bg-white"
                  >
                    Start fresh
                  </button>
                </div>
              )}
              <ProgressIndicator steps={STEPS} currentStep={step} />

              <div key={step} className="animate-fade-up mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                {/* STEP 1 */}
                {step === 1 && (
                  <div className="space-y-8">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Who is going to {destination.name}?</h2>
                      <p className="mt-1 text-sm text-slate-500">This helps us pick suitable activities.</p>
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {TRIP_TYPES.map((t) => {
                          const selected = prefs.tripType === t.value;
                          return (
                            <button
                              key={t.value}
                              type="button"
                              onClick={() => {
                                const patch: Partial<DestinationTripPrefs> = { tripType: t.value };
                                if (t.value === "solo") patch.travelers = 1;
                                if (t.value === "couple") patch.travelers = 2;
                                if ((t.value === "family" || t.value === "friends") && prefs.travelers < 3) patch.travelers = 4;
                                update(patch);
                              }}
                              aria-pressed={selected}
                              className={cn(
                                "relative rounded-2xl border-2 p-4 text-center transition",
                                selected ? "border-teal-500 bg-teal-50 shadow-md" : "border-slate-200 hover:border-teal-300"
                              )}
                            >
                              {selected && (
                                <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-white">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}
                              <div className="text-3xl">{t.emoji}</div>
                              <div className={cn("mt-2 text-sm font-bold", selected ? "text-teal-700" : "text-slate-700")}>{t.label}</div>
                              <div className="text-xs text-slate-400">{t.hint}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border-2 border-teal-100 bg-teal-50/40 p-5">
                        <p className="mb-4 text-sm font-bold text-slate-700">🗓️ How many days?</p>
                        <Stepper value={prefs.durationDays} min={2} max={10} unit="days" onChange={(n) => update({ durationDays: n })} />
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          {[2, 3, 5, 7].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => update({ durationDays: d })}
                              className={cn(
                                "rounded-full px-3 py-1 text-xs font-bold transition",
                                prefs.durationDays === d ? "bg-teal-600 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200 hover:ring-teal-300"
                              )}
                            >
                              {d} days
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-2xl border-2 border-teal-100 bg-teal-50/40 p-5">
                        <p className="mb-4 text-sm font-bold text-slate-700">👥 How many travelers?</p>
                        <Stepper
                          value={prefs.travelers}
                          min={1}
                          max={10}
                          unit={prefs.travelers === 1 ? "traveler" : "travelers"}
                          onChange={(n) => update({ travelers: n })}
                        />
                        <p className="mt-4 text-center text-xs text-slate-400">Rooms are planned for 2 people each.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                  <div className="space-y-10">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">What is your budget in {destination.name}?</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Estimated daily cost per person for {prefs.travelers} traveler{prefs.travelers > 1 ? "s" : ""}, excluding activities.
                      </p>
                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {BUDGET_TIERS.map((b) => {
                          const m = BUDGET_META[b];
                          const selected = prefs.budgetLevel === b;
                          return (
                            <button
                              key={b}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => update({ budgetLevel: b })}
                              className={cn(
                                "rounded-2xl border-2 p-4 text-left transition",
                                selected ? "border-teal-500 bg-teal-50 shadow-md" : "border-slate-200 hover:border-teal-300"
                              )}
                            >
                              <div className="text-2xl">{m.emoji}</div>
                              <div className={cn("mt-2 text-sm font-bold", selected ? "text-teal-700" : "text-slate-700")}>{m.label}</div>
                              <div className="text-lg font-extrabold text-slate-900">
                                {formatNPR(dailyCostPerPerson(destination.id, b, prefs.travelers))}
                              </div>
                              <div className="text-xs text-slate-400">per person / day</div>
                              <ul className="mt-3 space-y-1">
                                {m.perks.map((perk) => (
                                  <li key={perk} className="flex items-start gap-1.5 text-xs text-slate-500">
                                    <Check className={cn("mt-0.5 h-3 w-3 shrink-0", selected ? "text-teal-500" : "text-slate-300")} /> {perk}
                                  </li>
                                ))}
                              </ul>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-slate-900">How active do you want to be?</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {destination.name} is rated <span className="font-semibold capitalize text-slate-700">{destination.activityLevel}</span>. Your pace decides how full each day gets.
                      </p>
                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {PACE_META.map((p) => {
                          const selected = prefs.activityLevel === p.value;
                          return (
                            <button
                              key={p.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => update({ activityLevel: p.value })}
                              className={cn(
                                "rounded-2xl border-2 p-4 text-left transition",
                                selected ? "border-teal-500 bg-teal-50 shadow-md" : "border-slate-200 hover:border-teal-300"
                              )}
                            >
                              <div className="text-2xl">{p.emoji}</div>
                              <div className={cn("mt-2 text-sm font-bold", selected ? "text-teal-700" : "text-slate-700")}>{p.label}</div>
                              <div className="text-xs font-semibold text-slate-400">{p.tagline}</div>
                              <p className="mt-2 text-xs text-slate-500">{p.perDay}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3 */}
                {step === 3 && (
                  <div className="space-y-10">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">When will you visit {destination.name}?</h2>
                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {SEASONS.map((s) => {
                          const selected = prefs.season === s.value;
                          const best = destination.bestSeasons.includes(s.value);
                          const temp = destination.averageTempC.find((t) => t.season === s.value);
                          return (
                            <button
                              key={s.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => update({ season: s.value })}
                              className={cn(
                                "relative rounded-2xl border-2 p-4 text-left transition",
                                selected ? "border-teal-500 bg-teal-50 shadow-md" : "border-slate-200 hover:border-teal-300"
                              )}
                            >
                              {best && (
                                <span className="absolute -top-2.5 right-3 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                  Best time
                                </span>
                              )}
                              <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", selected ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-500")}>
                                <s.icon className="h-5 w-5" />
                              </span>
                              <div className={cn("mt-2 text-sm font-bold", selected ? "text-teal-700" : "text-slate-700")}>{s.label}</div>
                              <div className="text-xs text-slate-400">{s.months}</div>
                              {temp && (
                                <div className="mt-1 text-xs font-semibold text-slate-500">
                                  {temp.low}–{temp.high}°C
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                          <h2 className="text-lg font-bold text-slate-900">What do you want to do in {destination.name}?</h2>
                          <p className="mt-1 text-sm text-slate-500">
                            Pick the things you do not want to miss. We will schedule them and add suggestions around them.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => update({ activityIds: suggestActivityIds(destination.id, prefs) })}
                          className="shrink-0 rounded-xl bg-teal-50 px-4 py-2 text-sm font-bold text-teal-700 transition hover:bg-teal-100"
                        >
                          ✨ Pick for me
                        </button>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {availableFilters.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setFilter(c)}
                            className={cn(
                              "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition",
                              filter === c ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            )}
                          >
                            {c}
                          </button>
                        ))}
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {visibleActivities.map((act) => {
                          const selected = prefs.activityIds.includes(act.id);
                          const f = getActivityFlags(act, prefs);
                          return (
                            <button
                              key={act.id}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleActivity(act.id)}
                              className={cn(
                                "flex gap-3 rounded-2xl border-2 p-4 text-left transition",
                                selected ? "border-teal-500 bg-teal-50 shadow-sm" : "border-slate-200 hover:border-teal-300"
                              )}
                            >
                              <span className="text-2xl">{act.emoji}</span>
                              <span className="flex-1">
                                <span className="flex items-start justify-between gap-2">
                                  <span className={cn("text-sm font-bold", selected ? "text-teal-800" : "text-slate-800")}>{act.name}</span>
                                  {selected && (
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
                                      <Check className="h-3 w-3" />
                                    </span>
                                  )}
                                </span>
                                <span className="mt-0.5 block text-xs text-slate-500">{act.description}</span>
                                <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500">
                                  <span>{act.durationHrs} hrs</span>
                                  <span>{formatNPR(act.costNPR)} pp</span>
                                  <span className="capitalize">{act.category}</span>
                                </span>
                                {(f.badSeason || f.notFamily || f.tooIntense) && (
                                  <span className="mt-2 flex flex-wrap gap-1.5">
                                    {f.badSeason && (
                                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                        Poor in {prefs.season}
                                      </span>
                                    )}
                                    {f.notFamily && (
                                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                        Not ideal for kids
                                      </span>
                                    )}
                                    {f.tooIntense && (
                                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                        Harder than your pace
                                      </span>
                                    )}
                                  </span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-3 text-xs text-slate-400">{prefs.activityIds.length} selected</p>
                    </div>
                  </div>
                )}

                {/* STEP 4 */}
                {step === 4 && (
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Review your {destination.name} trip</h2>
                    <p className="mt-1 text-sm text-slate-500">Check everything, then we will build your day-by-day plan.</p>
                    <dl className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {[
                        { label: "Destination", value: destination.name, step: 0 },
                        { label: "Trip type", value: prefs.tripType ?? "—", step: 1 },
                        { label: "Duration", value: `${prefs.durationDays} days`, step: 1 },
                        { label: "Travelers", value: `${prefs.travelers}`, step: 1 },
                        { label: "Budget level", value: prefs.budgetLevel ?? "—", step: 2 },
                        { label: "Activity level", value: prefs.activityLevel ?? "—", step: 2 },
                        { label: "Season", value: prefs.season ?? "—", step: 3 },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center justify-between px-5 py-3 text-sm">
                          <dt className="font-medium text-slate-500">{row.label}</dt>
                          <dd className="flex items-center gap-3">
                            <span className="font-semibold capitalize text-slate-900">{row.value}</span>
                            {row.step > 0 ? (
                              <button type="button" onClick={() => goTo(row.step)} className="text-xs font-semibold text-teal-600 hover:text-teal-800">
                                Edit
                              </button>
                            ) : (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-400">Locked</span>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    <div className="mt-5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-700">Your must-do activities</p>
                        <button type="button" onClick={() => goTo(3)} className="text-xs font-semibold text-teal-600 hover:text-teal-800">
                          Edit
                        </button>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {chosenActivities.map((a) => (
                          <span key={a.id} className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
                            {a.emoji} {a.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                      Estimated starting cost:{" "}
                      <span className="font-extrabold text-slate-900">{formatNPR(cost.total)}</span> for {prefs.travelers} traveler
                      {prefs.travelers > 1 ? "s" : ""}. The final plan may add suggested activities around your picks.
                    </div>
                  </div>
                )}

                {/* Nav buttons */}
                <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
                  <button
                    type="button"
                    onClick={() => goTo(step - 1)}
                    disabled={step === 1}
                    className="flex items-center gap-1 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  {step < STEPS.length ? (
                    <button
                      type="button"
                      onClick={() => goTo(step + 1)}
                      disabled={!canProceed()}
                      className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Continue <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={loading}
                      className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Building your plan...
                        </>
                      ) : (
                        <>
                          Generate my {destination.name} plan <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Live summary */}
            <div className="lg:sticky lg:top-24 lg:self-start">
              <TripSummary destination={destination} prefs={prefs} activities={chosenActivities} onEdit={goTo} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
