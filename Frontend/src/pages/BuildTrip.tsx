import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mountain,
  Waves,
  Landmark,
  PawPrint,
  Flower2,
  Wallet,
  Gem,
  Gauge,
  Zap,
  Flame,
  Snowflake,
  Sun,
  Leaf,
  CloudSnow,
  ArrowRight,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import ProgressIndicator from "../components/ProgressIndicator";
import PreferenceCard from "../components/PreferencesCard";
import { useTrip } from "../context/TripContext";
import { useCatalog } from "../context/CatalogContext";
import { getRecommendations } from "../services/api";
import type { ActivityLevel, BudgetLevel, Season, TravelStyle } from "../types/travel";

const STEPS = ["Travel Style", "Budget & Pace", "Timing & Group", "Review"];

const TRAVEL_STYLES: { value: TravelStyle; label: string; icon: any; description: string }[] = [
  { value: "adventure", label: "Adventure", icon: Mountain, description: "Trekking, high passes & thrill" },
  { value: "relaxation", label: "Relaxation", icon: Waves, description: "Lakes, nature & slow travel" },
  { value: "culture", label: "Culture", icon: Landmark, description: "Temples, history & heritage" },
  { value: "wildlife", label: "Wildlife", icon: PawPrint, description: "Jungle safaris & nature" },
  { value: "spiritual", label: "Spiritual", icon: Flower2, description: "Pilgrimage & mindfulness" },
];

const BUDGETS: { value: BudgetLevel; label: string; icon: any; description: string }[] = [
  { value: "budget", label: "Budget", icon: Wallet, description: "Affordable, essential comforts" },
  { value: "moderate", label: "Moderate", icon: Gauge, description: "Balanced comfort & value" },
  { value: "luxury", label: "Luxury", icon: Gem, description: "Premium stays & service" },
];

const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; icon: any; description: string }[] = [
  { value: "easy", label: "Easy", icon: Sun, description: "Relaxed pace, minimal walking" },
  { value: "moderate", label: "Moderate", icon: Zap, description: "Some hiking & activity" },
  { value: "challenging", label: "Challenging", icon: Flame, description: "Demanding treks & altitude" },
];

const SEASONS: { value: Season; label: string; icon: any }[] = [
  { value: "spring", label: "Spring (Mar–May)", icon: Flower2 },
  { value: "summer", label: "Summer (Jun–Aug)", icon: Leaf },
  { value: "autumn", label: "Autumn (Sep–Nov)", icon: CloudSnow },
  { value: "winter", label: "Winter (Dec–Feb)", icon: Snowflake },
];

export default function BuildTrip() {
  const { preferences, setPreferences, setRecommendations } = useTrip();
  const { reload } = useCatalog();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const navigate = useNavigate();

  const toggleStyle = (style: TravelStyle) => {
    setPreferences((p) => ({
      ...p,
      travelStyles: p.travelStyles.includes(style) ? p.travelStyles.filter((s) => s !== style) : [...p.travelStyles, style],
    }));
  };

  const canProceed = () => {
    if (step === 1) return preferences.travelStyles.length > 0;
    if (step === 2) return preferences.budgetLevel !== null && preferences.activityLevel !== null;
    if (step === 3) return preferences.season !== null;
    return true;
  };

  const handleNext = () => {
    if (step < STEPS.length) setStep((s) => s + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setSubmitError("");
    try {
      // always match against the newest packages and prices from the backend
      const { packages } = await reload();
      const results = await getRecommendations(preferences, packages);
      setRecommendations(results);
      navigate("/recommendations");
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Could not load packages. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-slate-900">Build Your Perfect Trip</h1>
        <p className="mt-2 text-slate-500">Answer a few questions and let our engine recommend the best itinerary for you.</p>
      </div>

      <div className="mt-10">
        <ProgressIndicator steps={STEPS} currentStep={step} />
      </div>

      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {step === 1 && (
          <div>
            <h2 className="text-lg font-bold text-slate-900">What kind of experience are you looking for?</h2>
            <p className="mt-1 text-sm text-slate-500">Select all that apply.</p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {TRAVEL_STYLES.map((s) => (
                <PreferenceCard
                  key={s.value}
                  icon={s.icon}
                  label={s.label}
                  description={s.description}
                  selected={preferences.travelStyles.includes(s.value)}
                  onClick={() => toggleStyle(s.value)}
                />
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-10">

            {/* ── Budget Level ── */}
            <div>
              <h2 className="text-lg font-bold text-slate-900">What's your budget level?</h2>
              <p className="mt-1 text-sm text-slate-500">Drag the slider or tap a level to set your spending comfort.</p>

              {/* Slider */}
              <div className="mt-6">
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={1}
                  value={["budget", "moderate", "luxury"].indexOf(preferences.budgetLevel ?? "moderate")}
                  onChange={(e) => {
                    const levels: BudgetLevel[] = ["budget", "moderate", "luxury"];
                    setPreferences((p) => ({ ...p, budgetLevel: levels[Number(e.target.value)] }));
                  }}
                  className="w-full accent-teal-600 h-2 cursor-pointer"
                />
                {/* Slider labels */}
                <div className="mt-1 flex justify-between text-xs font-semibold text-slate-400">
                  <span>Budget</span>
                  <span>Moderate</span>
                  <span>Luxury</span>
                </div>
              </div>

              {/* Budget Cards */}
              <div className="mt-5 grid grid-cols-3 gap-3">
                {[
                  {
                    value: "budget" as BudgetLevel,
                    label: "Budget",
                    emoji: "🎒",
                    range: "NPR 15K–40K",
                    perks: ["Guesthouses & hostels", "Local dal bhat meals", "Shared transport", "Essential guides"],
                  },
                  {
                    value: "moderate" as BudgetLevel,
                    label: "Moderate",
                    emoji: "🏨",
                    range: "NPR 40K–120K",
                    perks: ["3-star hotels", "Mix of local & western", "Private transport", "Licensed guide"],
                  },
                  {
                    value: "luxury" as BudgetLevel,
                    label: "Luxury",
                    emoji: "💎",
                    range: "NPR 120K+",
                    perks: ["Luxury resorts & lodges", "Fine dining", "Private helicopter options", "Personal concierge"],
                  },
                ].map((b) => {
                  const selected = preferences.budgetLevel === b.value;
                  return (
                    <button
                      key={b.value}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, budgetLevel: b.value }))}
                      className={`rounded-2xl border-2 p-4 text-left transition-all ${selected
                          ? "border-teal-500 bg-teal-50 shadow-md"
                          : "border-slate-200 bg-white hover:border-teal-300"
                        }`}
                    >
                      <div className="text-2xl">{b.emoji}</div>
                      <div className={`mt-2 text-sm font-bold ${selected ? "text-teal-700" : "text-slate-700"}`}>
                        {b.label}
                      </div>
                      <div className={`text-xs font-semibold ${selected ? "text-teal-500" : "text-slate-400"}`}>
                        {b.range}
                      </div>
                      <ul className="mt-3 space-y-1">
                        {b.perks.map((p) => (
                          <li key={p} className="flex items-start gap-1.5 text-xs text-slate-500">
                            <span className={`mt-0.5 shrink-0 ${selected ? "text-teal-500" : "text-slate-300"}`}>✓</span>
                            {p}
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Activity Level ── */}
            <div>
              <h2 className="text-lg font-bold text-slate-900">How active do you want to be?</h2>
              <p className="mt-1 text-sm text-slate-500">Choose how physically demanding you want your trip to be.</p>

              {/* Activity visual bar selector */}
              <div className="mt-6 grid grid-cols-3 gap-3">
                {[
                  {
                    value: "easy" as ActivityLevel,
                    label: "Easy",
                    emoji: "🚶",
                    color: "teal",
                    bars: 1,
                    tagline: "Relaxed pace",
                    details: ["Short walks under 3 hrs", "No altitude concerns", "Suitable for all ages", "Cultural & scenic focus"],
                    examples: ["Kathmandu temples", "Pokhara lakeside", "Lumbini pilgrimage"],
                  },
                  {
                    value: "moderate" as ActivityLevel,
                    label: "Moderate",
                    emoji: "🥾",
                    color: "teal",
                    bars: 2,
                    tagline: "Some hiking",
                    details: ["4–6 hrs walking/day", "Mild altitude up to 3,500m", "Basic fitness needed", "Mix of trek & sightseeing"],
                    examples: ["Annapurna foothills", "Chitwan safari", "Poon Hill hike"],
                  },
                  {
                    value: "challenging" as ActivityLevel,
                    label: "Challenging",
                    emoji: "🧗",
                    color: "teal",
                    bars: 3,
                    tagline: "Demanding treks",
                    details: ["6–9 hrs trekking/day", "High altitude 5,000m+", "Good fitness required", "Technical mountain terrain"],
                    examples: ["Everest Base Camp", "Annapurna Circuit", "Upper Mustang"],
                  },
                ].map((a) => {
                  const selected = preferences.activityLevel === a.value;
                  return (
                    <button
                      key={a.value}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, activityLevel: a.value }))}
                      className={`rounded-2xl border-2 p-4 text-left transition-all ${selected
                          ? "border-teal-500 bg-teal-50 shadow-md"
                          : "border-slate-200 bg-white hover:border-teal-300"
                        }`}
                    >
                      {/* Emoji + intensity bars */}
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">{a.emoji}</span>
                        {/* Visual intensity bars */}
                        <div className="flex items-end gap-0.5">
                          {[1, 2, 3].map((bar) => (
                            <div
                              key={bar}
                              className={`w-2 rounded-sm transition-all ${bar <= a.bars
                                  ? selected ? "bg-teal-500" : "bg-slate-300"
                                  : "bg-slate-100"
                                }`}
                              style={{ height: `${bar * 8}px` }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className={`mt-2 text-sm font-bold ${selected ? "text-teal-700" : "text-slate-700"}`}>
                        {a.label}
                      </div>
                      <div className={`text-xs font-semibold ${selected ? "text-teal-500" : "text-slate-400"}`}>
                        {a.tagline}
                      </div>

                      {/* Details */}
                      <ul className="mt-3 space-y-1">
                        {a.details.map((d) => (
                          <li key={d} className="flex items-start gap-1.5 text-xs text-slate-500">
                            <span className={`mt-0.5 shrink-0 ${selected ? "text-teal-500" : "text-slate-300"}`}>✓</span>
                            {d}
                          </li>
                        ))}
                      </ul>

                      {/* Example packages */}
                      <div className="mt-3 border-t border-slate-100 pt-2">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">e.g.</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {a.examples.map((ex) => (
                            <span
                              key={ex}
                              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${selected ? "bg-teal-100 text-teal-700" : "bg-slate-100 text-slate-500"
                                }`}
                            >
                              {ex}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-lg font-bold text-slate-900">When are you planning to travel?</h2>
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {SEASONS.map((s) => (
                  <PreferenceCard
                    key={s.value}
                    icon={s.icon}
                    label={s.label}
                    selected={preferences.season === s.value}
                    onClick={() => setPreferences((p) => ({ ...p, season: s.value }))}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Trip Duration Card */}
              <div className="rounded-2xl border-2 border-teal-100 bg-teal-50/40 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-base">🗓️</span>
                  <span className="text-sm font-bold text-slate-700">Trip Duration</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setPreferences((p) => ({ ...p, durationDays: Math.max(2, p.durationDays - 1) }))}
                    disabled={preferences.durationDays <= 2}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-xl font-bold text-slate-600 shadow-sm transition hover:border-teal-400 hover:text-teal-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >−</button>
                  <div className="flex flex-col items-center">
                    <span className="text-4xl font-extrabold text-teal-600">{preferences.durationDays}</span>
                    <span className="text-xs font-semibold text-slate-400">days</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreferences((p) => ({ ...p, durationDays: Math.min(16, p.durationDays + 1) }))}
                    disabled={preferences.durationDays >= 16}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-xl font-bold text-slate-600 shadow-sm transition hover:border-teal-400 hover:text-teal-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >+</button>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {Array.from({ length: 15 }, (_, i) => i + 2).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, durationDays: d }))}
                      className={`h-6 w-6 rounded-full text-[10px] font-bold transition ${d <= preferences.durationDays
                          ? "bg-teal-500 text-white"
                          : "bg-slate-200 text-slate-400 hover:bg-teal-200"
                        }`}
                    >{d}</button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-400">Min 2 days · Max 16 days</p>
              </div>

              {/* Travelers Card */}
              <div className="rounded-2xl border-2 border-teal-100 bg-teal-50/40 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-base">👥</span>
                  <span className="text-sm font-bold text-slate-700">Number of Travelers</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setPreferences((p) => ({ ...p, travelers: Math.max(1, p.travelers - 1) }))}
                    disabled={preferences.travelers <= 1}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-xl font-bold text-slate-600 shadow-sm transition hover:border-teal-400 hover:text-teal-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >−</button>
                  <div className="flex flex-col items-center">
                    <span className="text-4xl font-extrabold text-teal-600">{preferences.travelers}</span>
                    <span className="text-xs font-semibold text-slate-400">
                      {preferences.travelers === 1 ? "solo traveler" : "travelers"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreferences((p) => ({ ...p, travelers: Math.min(10, p.travelers + 1) }))}
                    disabled={preferences.travelers >= 10}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-xl font-bold text-slate-600 shadow-sm transition hover:border-teal-400 hover:text-teal-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >+</button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPreferences((p) => ({ ...p, travelers: n }))}
                      title={`${n} traveler${n > 1 ? "s" : ""}`}
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${n <= preferences.travelers
                          ? "bg-teal-500 text-white shadow-sm"
                          : "bg-slate-200 text-slate-500 hover:bg-teal-200"
                        }`}
                    >{n}</button>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-400">Solo · Couple · Group up to 10</p>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <h2 className="text-lg font-bold text-slate-900">Review your preferences</h2>
            <dl className="mt-6 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {[
                { label: "Travel Styles", value: preferences.travelStyles.join(", ") || "Any" },
                { label: "Budget Level", value: preferences.budgetLevel || "Any" },
                { label: "Activity Level", value: preferences.activityLevel || "Any" },
                { label: "Preferred Season", value: preferences.season || "Any" },
                { label: "Trip Duration", value: `${preferences.durationDays} days` },
                { label: "Travelers", value: `${preferences.travelers}` },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between px-5 py-3 text-sm">
                  <dt className="font-medium text-slate-500">{row.label}</dt>
                  <dd className="font-semibold capitalize text-slate-900">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-slate-500">
              Click "Get Recommendations" and our engine will match you with the best travel packages, priced in
              Nepalese Rupees (NPR).
            </p>
          </div>
        )}

        {submitError && (
          <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{submitError}</p>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
          <button
            onClick={handleBack}
            disabled={step === 1}
            className="flex items-center gap-1 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {step < STEPS.length ? (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Matching...
                </>
              ) : (
                <>
                  Get Recommendations <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}