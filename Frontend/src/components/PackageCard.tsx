import { Link } from "react-router-dom";
import { Clock, Users, Star } from "lucide-react";
import type { TravelPackage } from "../types/travel";
import { formatNPR } from "../utils/currency";

export default function PackageCard({ pkg }: { pkg: TravelPackage }) {
  return (
    <Link
      to={`/packages/${pkg.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative h-48 overflow-hidden">
        <img src={pkg.image} alt={pkg.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
        <span className="absolute left-3 top-3 rounded-full bg-teal-600 px-3 py-1 text-xs font-semibold capitalize text-white shadow">
          {pkg.budgetLevel}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700">{pkg.title}</h3>
        <p className="line-clamp-2 text-sm text-slate-500">{pkg.summary}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {pkg.durationDays} days</span>
          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {pkg.groupSize}</span>
          <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {pkg.rating} ({pkg.reviewCount})</span>
        </div>
        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-3">
          <div>
            <p className="text-xs text-slate-400">Starting from</p>
            <p className="text-xl font-extrabold text-slate-900">{formatNPR(pkg.priceNPR)}</p>
          </div>
          <span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700 transition group-hover:bg-teal-600 group-hover:text-white">
            View Details
          </span>
        </div>
      </div>
    </Link>
  );
}
