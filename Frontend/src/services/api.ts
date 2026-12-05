import type { RecommendationResult, TravelPackage, TravelerPreferences } from "../types/travel";

const BUDGET_ORDER: Record<string, number> = { budget: 0, moderate: 1, luxury: 2 };
const ACTIVITY_ORDER: Record<string, number> = { easy: 0, moderate: 1, challenging: 2 };

export function scorePackage(pkg: TravelPackage, prefs: TravelerPreferences): { score: number; reasons: string[] }  {
  let score = 0;
  const maxScore = 100;
  const reasons: string[] = [];

  // Travel style match (35 pts)
  if (prefs.travelStyles.length > 0) {
    const overlap = pkg.travelStyles.filter((s) => prefs.travelStyles.includes(s));
    const styleScore = (overlap.length / prefs.travelStyles.length) * 35;
    score += styleScore;
    if (overlap.length > 0) {
      reasons.push(`Matches your interest in ${overlap.join(" & ")} travel`);
    }
  } else {
    score += 20;
  }

  // Budget match (20 pts)
  if (prefs.budgetLevel) {
    const diff = Math.abs(BUDGET_ORDER[pkg.budgetLevel] - BUDGET_ORDER[prefs.budgetLevel]);
    const budgetScore = Math.max(0, 20 - diff * 10);
    score += budgetScore;
    if (diff === 0) reasons.push(`Fits your ${prefs.budgetLevel} budget`);
  } else {
    score += 12;
  }

  // Activity level match (15 pts)
  if (prefs.activityLevel) {
    const diff = Math.abs(ACTIVITY_ORDER[pkg.activityLevel] - ACTIVITY_ORDER[prefs.activityLevel]);
    const activityScore = Math.max(0, 15 - diff * 7.5);
    score += activityScore;
    if (diff === 0) reasons.push(`Matches your preferred ${prefs.activityLevel} activity level`);
  } else {
    score += 9;
  }

  // Season match (15 pts)
  if (prefs.season) {
    if (pkg.bestSeasons.includes(prefs.season)) {
      score += 15;
      reasons.push(`Ideal during ${prefs.season}`);
    }
  } else {
    score += 9;
  }

  // Duration proximity (10 pts)
  if (prefs.durationDays) {
    const dayDiff = Math.abs(pkg.durationDays - prefs.durationDays);
    const durationScore = Math.max(0, 10 - dayDiff);
    score += durationScore;
    if (dayDiff <= 2) reasons.push(`Duration close to your ${prefs.durationDays}-day plan`);
  } else {
    score += 6;
  }

  // Interests keyword match (5 pts)
  if (prefs.interests.length > 0) {
    const text = (pkg.title + " " + pkg.summary).toLowerCase();
    const matched = prefs.interests.filter((i) => text.includes(i.toLowerCase()));
    if (matched.length > 0) {
      score += 5;
      reasons.push(`Includes highlights related to ${matched.join(", ")}`);
    }
  }

  if (reasons.length === 0) {
    reasons.push("A popular well-rounded itinerary across Nepal");
  }

  return { score: Math.min(maxScore, Math.round(score)), reasons };
}

/** Scores the given packages (the current, visible ones loaded from the backend) against the traveler's answers. */
export async function getRecommendations(prefs: TravelerPreferences, packages: TravelPackage[]): Promise<RecommendationResult[]> {
  // short pause so the "matching" step feels like a real engine
  await new Promise((resolve) => setTimeout(resolve, 500));

  const results: RecommendationResult[] = packages.map((pkg) => {
    const { score, reasons } = scorePackage(pkg, prefs);
    return { package: pkg, score, reasons };
  });

  return results.sort((a, b) => b.score - a.score);
}
