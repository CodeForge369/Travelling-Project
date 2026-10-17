import { Link, useNavigate } from "react-router-dom";
import { RefreshCcw, ArrowLeft } from "lucide-react";
import { useTrip } from "../context/TripContext";
import RecommendationCard from "../components/RecommendationCard";

export default function Recommendations() {
  const { recommendations, preferences, resetPreferences } = useTrip();
  const navigate = useNavigate();

  if (recommendations.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-slate-900">No recommendations yet</h1>
        <p className="mt-2 text-slate-500">Tell us about your travel preferences first to get personalized matches.</p>
        <Link
          to="/build-trip"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white hover:bg-teal-700"
        >
          Build My Trip
        </Link>
      </div>
    );
  }

  const handleRestart = () => {
    resetPreferences();
    navigate("/build-trip");
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-14">
      <Link to="/build-trip" className="flex w-fit items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> Edit preferences
      </Link>

      <div className="mt-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Your Personalized Recommendations</h1>
          <p className="mt-2 text-slate-500">
            Based on your preferences for{" "}
            <span className="font-semibold text-teal-700">{preferences.travelStyles.join(", ") || "any style"}</span> travel,
            we found {recommendations.length} great matches.
          </p>
        </div>
        <button
          onClick={handleRestart}
          className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
        >
          <RefreshCcw className="h-4 w-4" /> Start Over
        </button>
      </div>

      <div className="mt-10 space-y-6">
        {recommendations.map((r, i) => (
          <RecommendationCard key={r.package.id} result={r} rank={i + 1} />
        ))}
      </div>
    </div>
  );
}
