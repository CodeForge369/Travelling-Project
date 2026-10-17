import { createContext, useContext, useState, type ReactNode } from "react";
import type { RecommendationResult, TravelerPreferences } from "../types/travel";

interface TripContextValue {
  preferences: TravelerPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<TravelerPreferences>>;
  recommendations: RecommendationResult[];
  setRecommendations: (r: RecommendationResult[]) => void;
  resetPreferences: () => void;
}

const defaultPreferences: TravelerPreferences = {
  travelStyles: [],
  budgetLevel: null,
  activityLevel: null,
  season: null,
  durationDays: 7,
  travelers: 2,
  interests: [],
};

const TripContext = createContext<TripContextValue | undefined>(undefined);

export function TripProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<TravelerPreferences>(defaultPreferences);
  const [recommendations, setRecommendations] = useState<RecommendationResult[]>([]);

  const resetPreferences = () => {
    setPreferences(defaultPreferences);
    setRecommendations([]);
  };

  return (
    <TripContext.Provider value={{ preferences, setPreferences, recommendations, setRecommendations, resetPreferences }}>
      {children}
    </TripContext.Provider>
  );
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error("useTrip must be used within TripProvider");
  return ctx;
}
