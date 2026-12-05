import { getActivitiesForDestination, type DayPeriod, type PlanActivity } from "../data/destinationActivities";
import { scorePackage } from "./api";
import type {
  ActivityLevel,
  BudgetLevel,
  Destination,
  RecommendationResult,
  Season,
  TravelPackage,
  TravelStyle,
  TravelerPreferences,
} from "../types/travel";

export type TripType = "solo" | "couple" | "family" | "friends";

/** What the user chooses inside the Pokhara (destination-specific) planner */
export interface DestinationTripPrefs {
  durationDays: number;
  travelers: number;
  tripType: TripType | null;
  budgetLevel: BudgetLevel | null;
  activityLevel: ActivityLevel | null;
  season: Season | null;
  /** ids of PlanActivity the user ticked */
  activityIds: string[];
}

export const DEFAULT_DESTINATION_PREFS: DestinationTripPrefs = {
  durationDays: 4,
  travelers: 2,
  tripType: null,
  budgetLevel: null,
  activityLevel: null,
  season: null,
  activityIds: [],
};

const ACTIVITY_ORDER: Record<ActivityLevel, number> = { easy: 0, moderate: 1, challenging: 2 };

/* ---------- Cost model (mock figures, in NPR) ---------- */

const STAY_PER_NIGHT: Record<BudgetLevel, number> = { budget: 1800, moderate: 6000, luxury: 18000 };
const FOOD_PER_PERSON_DAY: Record<BudgetLevel, number> = { budget: 1200, moderate: 2500, luxury: 5500 };
const TRANSPORT_PER_DAY: Record<BudgetLevel, number> = { budget: 1000, moderate: 2500, luxury: 6000 };

const STAY_LABEL: Record<BudgetLevel, string> = {
  budget: "Guesthouse or hostel",
  moderate: "3-star boutique hotel",
  luxury: "Premium resort or lodge",
};

/** Remote regions cost more than city destinations */
const COST_MULTIPLIER: Record<string, number> = {
  pokhara: 1,
  kathmandu: 1.1,
  chitwan: 1.2,
  lumbini: 0.9,
  annapurna: 1.3,
  mustang: 1.6,
  everest: 1.8,
};

export const BUDGET_TIERS: BudgetLevel[] = ["budget", "moderate", "luxury"];

export function dailyCostPerPerson(destinationId: string, budget: BudgetLevel, travelers = 2): number {
  const m = COST_MULTIPLIER[destinationId] ?? 1;
  const rooms = Math.ceil(travelers / 2);
  const stayPerPerson = (STAY_PER_NIGHT[budget] * rooms) / travelers;
  const transportPerPerson = TRANSPORT_PER_DAY[budget] / travelers;
  return Math.round((stayPerPerson + FOOD_PER_PERSON_DAY[budget] + transportPerPerson) * m);
}

export interface CostBreakdown {
  stay: number;
  food: number;
  transport: number;
  activities: number;
  total: number;
  perPerson: number;
}

export function estimateCost(
  destinationId: string,
  prefs: DestinationTripPrefs,
  activities: PlanActivity[]
): CostBreakdown {
  const budget = prefs.budgetLevel ?? "moderate";
  const m = COST_MULTIPLIER[destinationId] ?? 1;
  const nights = Math.max(1, prefs.durationDays - 1);
  const rooms = Math.ceil(prefs.travelers / 2);
  const transportMultiplier = prefs.travelers > 4 ? 1.5 : 1;

  const stay = Math.round(nights * rooms * STAY_PER_NIGHT[budget] * m);
  const food = Math.round(prefs.durationDays * prefs.travelers * FOOD_PER_PERSON_DAY[budget] * m);
  const transport = Math.round(prefs.durationDays * TRANSPORT_PER_DAY[budget] * m * transportMultiplier);
  const activitiesCost = Math.round(activities.reduce((sum, act) => sum + act.costNPR, 0) * prefs.travelers);
  const total = stay + food + transport + activitiesCost;

  return { stay, food, transport, activities: activitiesCost, total, perPerson: Math.round(total / prefs.travelers) };
}

/* ---------- Activity suitability helpers ---------- */

export interface ActivityFlags {
  tooIntense: boolean;
  notFamily: boolean;
  badSeason: boolean;
}

export function getActivityFlags(act: PlanActivity, prefs: DestinationTripPrefs): ActivityFlags {
  return {
    tooIntense:
      prefs.activityLevel !== null && ACTIVITY_ORDER[act.intensity] > ACTIVITY_ORDER[prefs.activityLevel],
    notFamily: prefs.tripType === "family" && !act.familyFriendly,
    badSeason: prefs.season !== null && (act.avoidSeasons?.includes(prefs.season) ?? false),
  };
}

/** Auto-pick a sensible shortlist based on what the user has chosen so far */
export function suggestActivityIds(destinationId: string, prefs: DestinationTripPrefs, limit = 5): string[] {
  const catalog = getActivitiesForDestination(destinationId);
  const good = catalog.filter((act) => {
    const f = getActivityFlags(act, prefs);
    return !f.tooIntense && !f.notFamily && !f.badSeason;
  });
  // keep it varied: prefer one activity per category first, then cheaper ones
  const byCategory = new Map<TravelStyle, PlanActivity[]>();
  good.forEach((act) => byCategory.set(act.category, [...(byCategory.get(act.category) ?? []), act]));
  const picked: PlanActivity[] = [];
  byCategory.forEach((list) => picked.push(list.sort((x, y) => x.costNPR - y.costNPR)[0]));
  const rest = good.filter((g) => !picked.includes(g)).sort((x, y) => x.costNPR - y.costNPR);
  return [...picked, ...rest].slice(0, limit).map((x) => x.id);
}

/* ---------- Carry-over from "Build My Trip" (TravelerPreferences) ---------- */

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Activities of this destination that fit what the user already told Build My Trip */
export function preselectActivityIds(
  destinationId: string,
  prefs: DestinationTripPrefs,
  styles: TravelStyle[],
  interests: string[],
  limit = 5
): string[] {
  if (styles.length === 0 && interests.length === 0) return [];
  const wanted = interests.map((i) => i.toLowerCase());
  return getActivitiesForDestination(destinationId)
    .map((act) => {
      const text = `${act.name} ${act.description} ${act.keyword}`.toLowerCase();
      const styleMatch = styles.includes(act.category);
      const interestMatch = wanted.some((w) => text.includes(w));
      return { act, rank: Number(styleMatch) + Number(interestMatch) * 2 };
    })
    .filter(({ act, rank }) => {
      if (rank === 0) return false;
      const f = getActivityFlags(act, prefs);
      return !f.tooIntense && !f.notFamily && !f.badSeason;
    })
    .sort((x, y) => y.rank - x.rank || x.act.costNPR - y.act.costNPR)
    .slice(0, limit)
    .map(({ act }) => act.id);
}

/**
 * Turn the answers a user already gave in Build My Trip into planner preferences.
 * `hasData` is false when the user has not filled anything in yet.
 */
export function prefsFromTravelerPreferences(
  destinationId: string,
  t: TravelerPreferences
): { prefs: DestinationTripPrefs; hasData: boolean } {
  const hasData = Boolean(t.budgetLevel || t.activityLevel || t.season || t.travelStyles.length > 0);
  if (!hasData) return { prefs: DEFAULT_DESTINATION_PREFS, hasData: false };

  const travelers = clamp(t.travelers, 1, 10);
  const base: DestinationTripPrefs = {
    durationDays: clamp(t.durationDays, 2, 10),
    travelers,
    // only solo and couple can be inferred safely from the traveler count
    tripType: travelers === 1 ? "solo" : travelers === 2 ? "couple" : null,
    budgetLevel: t.budgetLevel,
    activityLevel: t.activityLevel,
    season: t.season,
    activityIds: [],
  };
  return { prefs: { ...base, activityIds: preselectActivityIds(destinationId, base, t.travelStyles, t.interests) }, hasData: true };
}

/** Write planner choices back so Build My Trip and the planner stay in sync */
export function travelerPrefsFromPlanner(
  prefs: DestinationTripPrefs,
  chosen: PlanActivity[]
): Partial<TravelerPreferences> {
  const styles = Array.from(new Set(chosen.map((c) => c.category)));
  return {
    ...(styles.length > 0 ? { travelStyles: styles } : {}),
    budgetLevel: prefs.budgetLevel,
    activityLevel: prefs.activityLevel,
    season: prefs.season,
    durationDays: prefs.durationDays,
    travelers: prefs.travelers,
  };
}

/* ---------- Plan generation ---------- */

export interface PlanItem {
  period: DayPeriod;
  activity: PlanActivity | null; // null = free time / arrival / departure
  label?: string;
  note?: string;
  chosen: boolean; // true if the user explicitly picked it
}

export interface PlanDay {
  day: number;
  title: string;
  items: PlanItem[];
}

export interface StayOption {
  level: BudgetLevel;
  label: string;
  perNightNPR: number;
  matches: boolean;
}

export interface GeneratedPlan {
  destination: Destination;
  prefs: DestinationTripPrefs;
  days: PlanDay[];
  unplaced: PlanActivity[];
  costs: CostBreakdown;
  stays: StayOption[];
  warnings: string[];
  tips: string[];
  weather: { low: number; high: number } | null;
  packages: RecommendationResult[];
  chosenActivities: PlanActivity[];
}

const PERIOD_ORDER: DayPeriod[] = ["morning", "afternoon", "evening"];

function slotsForDay(dayIndex: number, total: number): DayPeriod[] {
  if (total === 1) return ["morning", "afternoon", "evening"];
  if (dayIndex === 0) return ["afternoon", "evening"];
  if (dayIndex === total - 1) return ["morning"];
  return PERIOD_ORDER;
}

function maxPerDay(level: ActivityLevel | null): number {
  if (level === "easy") return 2;
  return 3;
}

export function generatePlan(
  destination: Destination,
  prefs: DestinationTripPrefs,
  /** the current, visible packages loaded from the backend */
  packages: TravelPackage[]
): GeneratedPlan {
  const catalog = getActivitiesForDestination(destination.id);
  const chosen = catalog.filter((act) => prefs.activityIds.includes(act.id));

  // Extra suggestions to fill otherwise empty slots
  const extras = catalog
    .filter((act) => !prefs.activityIds.includes(act.id))
    .filter((act) => {
      const f = getActivityFlags(act, prefs);
      return !f.tooIntense && !f.notFamily && !f.badSeason;
    })
    .sort((x, y) => {
      const chosenCats = new Set(chosen.map((c) => c.category));
      return Number(chosenCats.has(y.category)) - Number(chosenCats.has(x.category));
    });

  const pool: { act: PlanActivity; chosen: boolean }[] = [
    ...chosen.map((act) => ({ act, chosen: true })),
    ...extras.map((act) => ({ act, chosen: false })),
  ];
  const used = new Set<string>();
  const cap = maxPerDay(prefs.activityLevel);

  const days: PlanDay[] = [];
  for (let d = 0; d < prefs.durationDays; d++) {
    const isFirst = d === 0 && prefs.durationDays > 1;
    const isLast = d === prefs.durationDays - 1 && prefs.durationDays > 1;
    const items: PlanItem[] = [];
    let count = 0;

    if (isFirst) {
      items.push({
        period: "afternoon",
        activity: null,
        label: `Arrive in ${destination.name}`,
        note: "Check in, freshen up and settle in. Keep the first afternoon light.",
        chosen: false,
      });
    }

    for (const slot of slotsForDay(d, prefs.durationDays)) {
      if (isFirst && slot === "afternoon") continue; // arrival block already placed
      if (count >= cap) break;
      // Departure day: only a short (2 hrs or less) activity the user explicitly picked, never auto-suggestions
      const pick = pool.find(
        (p) =>
          !used.has(p.act.id) &&
          p.act.periods.includes(slot) &&
          (!isLast || (p.chosen && p.act.durationHrs <= 2))
      );
      if (pick) {
        used.add(pick.act.id);
        items.push({ period: slot, activity: pick.act, chosen: pick.chosen });
        count++;
      }
    }

    if (isLast) {
      items.push({
        period: "morning",
        activity: null,
        label: "Departure",
        note: "Breakfast, then transfer to the airport or bus park. Leave a buffer for your journey.",
        chosen: false,
      });
    }

    const real = items.filter((i) => i.activity);
    if (real.length === 0 && !isFirst && !isLast) {
      items.push({
        period: "morning",
        activity: null,
        label: "Leisure day",
        note: "Free day to rest, shop or repeat a favourite spot.",
        chosen: false,
      });
    }

    let title: string;
    if (isFirst) title = `Arrival in ${destination.name}`;
    else if (isLast) title = "Departure day";
    else if (real.length > 0) {
      title = real.slice(0, 2).map((r) => r.activity!.name.split(" & ")[0]).join(" + ");
    } else title = "Leisure day";

    items.sort((x, y) => PERIOD_ORDER.indexOf(x.period) - PERIOD_ORDER.indexOf(y.period));
    days.push({ day: d + 1, title, items });
  }

  const placedChosen = new Set(
    days.flatMap((day) => day.items.filter((i) => i.activity && i.chosen).map((i) => i.activity!.id))
  );
  const unplaced = chosen.filter((c) => !placedChosen.has(c.id));

  const placedActivities = days.flatMap((day) => day.items.filter((i) => i.activity).map((i) => i.activity!));
  const costs = estimateCost(destination.id, prefs, placedActivities);

  const budget = prefs.budgetLevel ?? "moderate";
  const mult = COST_MULTIPLIER[destination.id] ?? 1;
  const stays: StayOption[] = BUDGET_TIERS.map((level) => ({
    level,
    label: `${STAY_LABEL[level]} in ${destination.name}`,
    perNightNPR: Math.round(STAY_PER_NIGHT[level] * mult),
    matches: level === budget,
  }));

  /* warnings & tips */
  const warnings: string[] = [];
  if (prefs.season && !destination.bestSeasons.includes(prefs.season)) {
    warnings.push(
      `${capitalize(prefs.season)} is not the best season for ${destination.name}. Expect ${prefs.season === "summer" ? "monsoon rain and cloudy views" : "less comfortable conditions"}.`
    );
  }
  if (
    prefs.activityLevel &&
    ACTIVITY_ORDER[destination.activityLevel] > ACTIVITY_ORDER[prefs.activityLevel]
  ) {
    warnings.push(
      `${destination.name} is generally a ${destination.activityLevel} destination. Your chosen pace is lighter, so some highlights were left out.`
    );
  }
  chosen.forEach((act) => {
    const f = getActivityFlags(act, prefs);
    if (f.badSeason) warnings.push(`${act.name}: ${act.seasonNote ?? "not ideal in your chosen season."}`);
    if (f.notFamily) warnings.push(`${act.name} may not suit children. Check age limits with the operator.`);
    if (f.tooIntense) warnings.push(`${act.name} is ${act.intensity}, which is above your chosen activity level.`);
  });
  if (unplaced.length > 0) {
    warnings.push(
      `${unplaced.map((u) => u.name).join(", ")} did not fit in a ${prefs.durationDays}-day trip. Add days or remove an activity.`
    );
  }

  const weather = prefs.season
    ? destination.averageTempC.find((t) => t.season === prefs.season) ?? null
    : null;

  const tips: string[] = [];
  if (weather) {
    tips.push(`Expect ${weather.low}°C to ${weather.high}°C. ${weather.low < 10 ? "Pack warm layers for mornings and evenings." : "Light layers will do for most days."}`);
  }
  if (prefs.season === "summer") tips.push("Bring a rain jacket and quick-dry clothes. Book outdoor activities with a flexible date.");
  if (prefs.season === "winter") tips.push("Mornings and nights can be cold. Bring a warm jacket and a hat.");
  if (placedActivities.some((a) => a.intensity !== "easy")) tips.push("Wear broken-in walking shoes and carry a refillable water bottle.");
  if (placedActivities.some((a) => a.periods.includes("morning") && /sunrise/i.test(a.name))) {
    tips.push("Sunrise trips start before dawn. Pack a warm layer and keep the evening before light.");
  }
  tips.push("Carry some cash in NPR. Small shops and local boats often do not accept cards.");

  /* ready-made package matching (destination-only) */
  const derivedStyles = Array.from(new Set(chosen.map((c) => c.category)));
  const pkgPrefs = {
    travelStyles: derivedStyles.length ? derivedStyles : destination.tags,
    budgetLevel: prefs.budgetLevel,
    activityLevel: prefs.activityLevel,
    season: prefs.season,
    durationDays: prefs.durationDays,
    travelers: prefs.travelers,
    interests: chosen.map((c) => c.keyword),
  };
  const matched: RecommendationResult[] = packages
    .filter((p) => p.destinationIds.includes(destination.id))
    .map((pkg) => {
      const { score, reasons } = scorePackage(pkg, pkgPrefs);
      return { package: pkg, score, reasons };
    })
    .sort((x, y) => y.score - x.score);

  return {
    destination,
    prefs,
    days,
    unplaced,
    costs,
    stays,
    warnings,
    tips,
    weather,
    packages: matched,
    chosenActivities: chosen,
  };
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
