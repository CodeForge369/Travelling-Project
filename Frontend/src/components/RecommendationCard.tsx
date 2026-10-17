import { Link } from "react-router-dom";
import { Clock, Users } from "lucide-react";
import type { RecommendationResult } from "../types/travel";
import { formatNPR } from "../utils/currency";
import MatchScore from "./MatchScore";
import WhyMatch from "./WhyMatch";

export default function RecommendationCard({ result, rank }: { result: RecommendationResult; rank: number }) {
  const { package: pkg, score, reasons } = result;
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg sm:flex-row">
      <div className="relative h-48 shrink-0 sm:h-auto sm:w-72">
        <img src={pkg.image} alt={pkg.title} className="h-full w-full object-cover" />
        {rank <= 3 && (
          <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900 shadow">
            #{rank} Top Match
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{pkg.title}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-slate-500">{pkg.summary}</p>
          </div>
          <MatchScore score={score} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {pkg.durationDays} days</span>
          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {pkg.groupSize}</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 capitalize">{pkg.budgetLevel}</span>
        </div>
        <div className="rounded-xl bg-teal-50/60 p-3">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-teal-700">Why this matches you</p>
          <WhyMatch reasons={reasons} />
        </div>
        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <p className="text-xs text-slate-400">Starting from</p>
            <p className="text-xl font-extrabold text-slate-900">{formatNPR(pkg.priceNPR)}</p>
          </div>
          <Link
            to={`/packages/${pkg.id}`}
            className="rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
          >
            View Package
          </Link>
        </div>
      </div>
    </div>
  );
}
