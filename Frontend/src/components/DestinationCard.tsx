import { Link } from "react-router-dom";
import { MapPin, Star, ArrowUpRight } from "lucide-react";
import type { Destination } from "../types/travel";

export default function DestinationCard({ destination }: { destination: Destination }) {
  return (
    <Link
      to={`/destinations/${destination.id}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative h-56 overflow-hidden">
        <img
          src={destination.image}
          alt={destination.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/0 to-black/0" />
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          {destination.rating}
        </div>
        <div className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white/90">
          <MapPin className="h-3.5 w-3.5" />
          {destination.region}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-900">{destination.name}</h3>
          <ArrowUpRight className="h-5 w-5 shrink-0 text-teal-600 opacity-0 transition group-hover:opacity-100" />
        </div>
        <p className="text-sm font-medium text-teal-700">{destination.tagline}</p>
        <p className="line-clamp-2 text-sm text-slate-500">{destination.description}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {destination.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
