import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { MapPin, Star, Mountain, Activity, Thermometer, ArrowLeft, ArrowRight } from "lucide-react";
import CatalogStatus from "../components/CatalogStatus";
import { useCatalog } from "../context/CatalogContext";
import PackageCard from "../components/PackageCard";
import type { Season } from "../types/travel";
import { cn } from "../utils/cn";

const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];

export default function DestinationDetails() {
  const { id } = useParams();
  const { packages, status, error, retry, getDestinationById } = useCatalog();
  const destination = id ? getDestinationById(id) : undefined;
  const [activeSeason, setActiveSeason] = useState<Season>("autumn");

  if (status !== "ready") {
    return <CatalogStatus status={status} error={error} onRetry={retry} label="Loading destination..." />;
  }

  if (!destination) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Destination not found</h1>
        <Link to="/destinations" className="mt-4 inline-block text-teal-700 hover:underline">
          Back to destinations
        </Link>
      </div>
    );
  }

  const relatedPackages = packages.filter((p) => p.destinationIds.includes(destination.id));
  const temp = destination.averageTempC.find((t) => t.season === activeSeason);

  return (
    <div>
      <div className="relative h-[50vh] min-h-85px">
        <img src={destination.image} alt={destination.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-6 pb-10 lg:px-8">
          <Link to="/destinations" className="mb-4 flex w-fit items-center gap-1 text-sm font-medium text-white/80 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to destinations
          </Link>
          <div className="flex items-center gap-2 text-sm font-medium text-teal-300">
            <MapPin className="h-4 w-4" /> {destination.region}
          </div>
          <h1 className="mt-1 text-3xl font-extrabold text-white sm:text-5xl">{destination.name}</h1>
          <p className="mt-2 text-lg text-slate-200">{destination.tagline}</p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-14 lg:grid-cols-3 lg:px-8">
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold text-slate-900">About {destination.name}</h2>
          <p className="mt-3 leading-relaxed text-slate-600">{destination.description}</p>

          <h3 className="mt-8 text-lg font-bold text-slate-900">Highlights</h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {destination.highlights.map((h) => (
              <div key={h} className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-slate-100">
                <Star className="h-4 w-4 shrink-0 text-amber-400" /> {h}
              </div>
            ))}
          </div>

          <h3 className="mt-10 text-lg font-bold text-slate-900">Weather & Best Time to Visit</h3>
          <div className="mt-4 flex gap-2 overflow-x-auto">
            {SEASONS.map((s) => (
              <button
                key={s}
                onClick={() => setActiveSeason(s)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm font-semibold capitalize transition",
                  activeSeason === s ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
                  destination.bestSeasons.includes(s) && activeSeason !== s && "ring-2 ring-teal-300"
                )}
              >
                {s}
              </button>
            ))}
          </div>
          {temp && (
            <div className="mt-4 flex items-center gap-4 rounded-xl bg-slate-50 p-5 ring-1 ring-slate-100">
              <Thermometer className="h-8 w-8 text-teal-600" />
              <div>
                <p className="text-sm text-slate-500 capitalize">{activeSeason} temperature range</p>
                <p className="text-xl font-bold text-slate-900">
                  {temp.low}°C – {temp.high}°C
                </p>
              </div>
              {destination.bestSeasons.includes(activeSeason) && (
                <span className="ml-auto rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Recommended Season
                </span>
              )}
            </div>
          )}
        </div>

        {/* Sidebar info card */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Quick Facts</h3>
            <div className="mt-4 space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <Mountain className="h-5 w-5 text-teal-600" />
                <div>
                  <p className="text-slate-400">Altitude</p>
                  <p className="font-semibold text-slate-800">{destination.altitude}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5 text-teal-600" />
                <div>
                  <p className="text-slate-400">Activity Level</p>
                  <p className="font-semibold capitalize text-slate-800">{destination.activityLevel}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                <div>
                  <p className="text-slate-400">Rating</p>
                  <p className="font-semibold text-slate-800">{destination.rating} / 5</p>
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {destination.tags.map((t) => (
                <span key={t} className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium capitalize text-teal-700">
                  {t}
                </span>
              ))}
            </div>
            <Link
              to={`/plan-trip/${destination.id}`}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white transition hover:bg-teal-700"
            >
              Plan a trip here <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {relatedPackages.length > 0 && (
        <section className="bg-slate-50 py-16">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-slate-900">Packages including {destination.name}</h2>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPackages.map((p) => (
                <PackageCard key={p.id} pkg={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
