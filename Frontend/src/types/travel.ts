export type TravelStyle = "adventure" | "relaxation" | "culture" | "wildlife" | "spiritual";
export type BudgetLevel = "budget" | "moderate" | "luxury";
export type ActivityLevel = "easy" | "moderate" | "challenging";
export type Season = "spring" | "summer" | "autumn" | "winter";

export interface Destination {
  id: string;
  name: string;
  region: string;
  tagline: string;
  description: string;
  image: string;
  tags: TravelStyle[];
  bestSeasons: Season[];
  altitude: string;
  activityLevel: ActivityLevel;
  highlights: string[];
  averageTempC: { season: Season; low: number; high: number }[];
  rating: number;
}

export interface ItineraryDay {
  day: number;
  title: string;
  description: string;
}

export interface TravelPackage {
  id: string;
  title: string;
  destinationIds: string[];
  durationDays: number;
  priceNPR: number;
  budgetLevel: BudgetLevel;
  travelStyles: TravelStyle[];
  activityLevel: ActivityLevel;
  bestSeasons: Season[];
  image: string;
  summary: string;
  inclusions: string[];
  exclusions: string[];
  itinerary: ItineraryDay[];
  groupSize: string;
  rating: number;
  reviewCount: number;
}

export interface TravelerPreferences {
  travelStyles: TravelStyle[];
  budgetLevel: BudgetLevel | null;
  activityLevel: ActivityLevel | null;
  season: Season | null;
  durationDays: number;
  travelers: number;
  interests: string[];
}

export interface RecommendationResult {
  package: TravelPackage;
  score: number;
  reasons: string[];
}

export interface Booking {
  id: string;
  userId: string;
  packageId: string;
  packageTitle: string;
  travelers: number;
  startDate: string;
  totalPriceNPR: number;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  createdAt: string;
  fullName: string;
  email: string;
  phone: string;
  notes?: string;
  cancelledAt?: string | null;
  cancelReason?: string | null;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  country?: string;
  createdAt: string;
  avatarColor: string;
  role?: "user" | "admin";
}
