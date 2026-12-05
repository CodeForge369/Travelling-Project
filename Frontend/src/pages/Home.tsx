import { Link } from "react-router-dom";
import { Compass, Sparkles, ShieldCheck, MapPin, ArrowRight, Star } from "lucide-react";
import SectionHeader from "../components/SectionHeader";
import DestinationCard from "../components/DestinationCard";
import PackageCard from "../components/PackageCard";
import CatalogStatus from "../components/CatalogStatus";
import { useCatalog } from "../context/CatalogContext";

const STATS = [
  { label: "Curated Destinations", value: "7+" },
  { label: "Travel Packages", value: "25+" },
  { label: "Happy Travelers", value: "12,000+" },
  { label: "Avg. Rating", value: "4.8/5" },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI-Powered Matching",
    description: "Tell us your travel style, budget & season — our engine finds the perfect itinerary for you.",
  },
  {
    icon: Compass,
    title: "Handpicked Destinations",
    description: "From Everest to Lumbini, every destination is curated by local travel experts.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Pricing",
    description: "All prices shown clearly in Nepalese Rupees (NPR) — no hidden fees, no surprises.",
  },
];

export default function Home() {
  const { destinations, packages, status, error, retry } = useCatalog();
  return (
    <div>
      {/* Hero */}
      <section className="relative flex min-h-[85vh] items-center overflow-hidden">
        <img src="/images/hero/nepal-hero.jpg" alt="Himalayas at sunrise" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-slate-950 via-slate-950/50 to-slate-950/20" />
        <div className="relative z-10 mx-auto max-w-4xl px-6 py-24 text-center text-white">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium backdrop-blur">
            <Sparkles className="h-4 w-4 text-teal-300" /> AI-Powered Nepal Travel Planning
          </span>
          <h1 className="text-4xl font-extrabold leading-tight sm:text-6xl">
            Discover Your Perfect <span className="text-teal-300">Nepal</span> Journey
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-200">
            From the peaks of Everest to the serenity of Lumbini — build a trip tailored to your style, budget, and
            dreams. Every price shown in Nepalese Rupees.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/build-trip"
              className="flex items-center gap-2 rounded-xl bg-teal-500 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-teal-500/30 transition hover:bg-teal-400"
            >
              Build My Trip <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              to="/destinations"
              className="rounded-xl border border-white/30 bg-white/10 px-7 py-3.5 text-base font-bold text-white backdrop-blur transition hover:bg-white/20"
            >
              Explore Destinations
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-slate-100 bg-white py-10">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 sm:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-3xl font-extrabold text-teal-700">{s.value}</p>
              <p className="mt-1 text-sm text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <SectionHeader
          eyebrow="Why NepalYatra"
          title="Travel planning made effortless"
          description="We combine local expertise with smart recommendations so you spend less time planning and more time exploring."
          align="center"
          className="mx-auto"
        />
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-500">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Destinations */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeader eyebrow="Top Picks" title="Popular Destinations" description="Explore the most loved places across Nepal." />
            <Link to="/destinations" className="flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800">
              View all destinations <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {status !== "ready" ? (
            <CatalogStatus status={status} error={error} onRetry={retry} compact />
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {destinations.slice(0, 4).map((d) => (
                <DestinationCard key={d.id} destination={d} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Packages */}
      <section className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <SectionHeader eyebrow="Best Value" title="Featured Travel Packages" description="Ready-made itineraries priced in Nepalese Rupees (NPR)." />
          <Link to="/packages" className="flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800">
            View all packages <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {status !== "ready" ? (
          <CatalogStatus status={status} error={error} onRetry={retry} compact />
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {packages.slice(0, 3).map((p) => (
              <PackageCard key={p.id} pkg={p} />
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-linear-to-br from-teal-700 via-teal-800 to-emerald-900 py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <MapPin className="mx-auto h-10 w-10 text-teal-300" />
          <h2 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">Not sure where to start?</h2>
          <p className="mx-auto mt-3 max-w-xl text-teal-100">
            Answer a few quick questions and let our recommendation engine build a personalized Nepal itinerary just
            for you — completely free.
          </p>
          <Link
            to="/build-trip"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-base font-bold text-teal-800 shadow-lg transition hover:bg-teal-50"
          >
            Start Building <ArrowRight className="h-5 w-5" />
          </Link>
          <div className="mt-6 flex items-center justify-center gap-1 text-teal-200">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
            ))}
            <span className="ml-2 text-sm">Rated 4.8/5 by 12,000+ travelers</span>
          </div>
        </div>
      </section>
    </div>
  );
}
