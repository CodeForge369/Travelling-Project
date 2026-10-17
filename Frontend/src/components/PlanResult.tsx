import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  RefreshCcw,
  Star,
  Thermometer,
  Users,
  Wallet,
} from "lucide-react";
import type { GeneratedPlan } from "../services/destinationPlanner";
import { formatNPR } from "../utils/currency";
import { cn } from "../utils/cn";

interface PlanResultProps {
  plan: GeneratedPlan;
  onEdit: () => void;
  onStartOver: () => void;
}

const PERIOD_LABEL = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" } as const;
const PERIOD_EMOJI = { morning: "🌅", afternoon: "☀️", evening: "🌙" } as const;

export default function PlanResult({ plan, onEdit, onStartOver }: PlanResultProps) {
  const { destination, prefs, days, costs } = plan;
  const [activeDay, setActiveDay] = useState(1);
  const day = days.find((d) => d.day === activeDay) ?? days[0];

  const breakdown = [
    { label: "Stay", value: costs.stay, emoji: "🛏️" },
    { label: "Food", value: costs.food, emoji: "🍛" },
    { label: "Local transport", value: costs.transport, emoji: "🚕" },
    { label: "Activities", value: costs.activities, emoji: "🎟️" },
  ];

  return (
    <div className="animate-fade-up space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
            ✨ Your personalised plan
          </span>
          <h2 className="mt-3 text-3xl font-extrabold text-slate-900">
            {prefs.durationDays} days in {destination.name}
          </h2>
          <p className="mt-1 text-slate-500">
            Built from your {prefs.budgetLevel} budget, {prefs.activityLevel} pace and {prefs.season} travel.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Edit preferences
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            <RefreshCcw className="h-4 w-4" /> Start over
          </button>
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: CalendarDays, label: "Duration", value: `${prefs.durationDays} days` },
          { icon: Users, label: "Travelers", value: `${prefs.travelers}` },
          { icon: Wallet, label: "Estimated total", value: formatNPR(costs.total) },
          { icon: Wallet, label: "Per person", value: formatNPR(costs.perPerson) },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <s.icon className="h-5 w-5 text-teal-600" />
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{s.label}</p>
            <p className="text-lg font-extrabold text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Warnings */}
      {plan.warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm font-bold text-amber-800">Things to know</p>
          <ul className="mt-2 space-y-1.5 text-sm text-amber-800">
            {plan.warnings.map((w) => (
              <li key={w} className="flex gap-2">
                <span aria-hidden>⚠️</span> {w}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Itinerary + side cards */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h3 className="text-xl font-bold text-slate-900">Day-by-day itinerary</h3>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Itinerary days">
            {days.map((d) => (
              <button
                key={d.day}
                type="button"
                role="tab"
                aria-selected={d.day === activeDay}
                onClick={() => setActiveDay(d.day)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
                  d.day === activeDay ? "bg-teal-600 text-white shadow" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                Day {d.day}
              </button>
            ))}
          </div>

          <div key={day.day} className="animate-fade-up mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-teal-600">Day {day.day}</p>
            <h4 className="text-xl font-extrabold text-slate-900">{day.title}</h4>

            <ol className="relative mt-6 space-y-6 border-l-2 border-teal-100 pl-6">
              {day.items.map((item, i) => (
                <li key={`${item.period}-${i}`} className="relative">
                  <span className="absolute -left-8.25 flex h-6 w-6 items-center justify-center rounded-full bg-white text-sm ring-2 ring-teal-200">
                    {item.activity ? item.activity.emoji : PERIOD_EMOJI[item.period]}
                  </span>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    {PERIOD_LABEL[item.period]}
                  </p>
                  {item.activity ? (
                    <>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <h5 className="font-bold text-slate-900">{item.activity.name}</h5>
                        {item.chosen ? (
                          <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Your pick
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                            Suggested
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{item.activity.description}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {item.activity.durationHrs} hrs
                        </span>
                        <span>{formatNPR(item.activity.costNPR)} per person</span>
                        <span className="capitalize">{item.activity.category}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <h5 className="mt-0.5 font-bold text-slate-900">{item.label}</h5>
                      {item.note && <p className="mt-1 text-sm text-slate-500">{item.note}</p>}
                    </>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-6">
          {/* Cost breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-bold text-slate-900">Cost breakdown</h3>
            <ul className="mt-3 space-y-2.5">
              {breakdown.map((b) => (
                <li key={b.label} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">
                    {b.emoji} {b.label}
                  </span>
                  <span className="font-semibold text-slate-900">{formatNPR(b.value)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-sm font-bold text-slate-900">Total</span>
              <span className="text-lg font-extrabold text-teal-700">{formatNPR(costs.total)}</span>
            </div>
            <p className="mt-2 text-xs text-slate-400">Estimates only. International flights are not included.</p>
          </div>

          {/* Stay options */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-bold text-slate-900">Where to stay</h3>
            <ul className="mt-3 space-y-2">
              {plan.stays.map((s) => (
                <li
                  key={s.level}
                  className={cn(
                    "rounded-xl border-2 p-3 text-sm",
                    s.matches ? "border-teal-500 bg-teal-50" : "border-slate-100"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold capitalize text-slate-800">{s.level}</span>
                    {s.matches && <span className="text-[10px] font-bold uppercase text-teal-700">Your budget</span>}
                  </div>
                  <p className="text-slate-500">{s.label}</p>
                  <p className="mt-0.5 font-semibold text-slate-800">{formatNPR(s.perNightNPR)} / night / room</p>
                </li>
              ))}
            </ul>
          </div>

          {/* Weather and tips */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 font-bold text-slate-900">
              <Thermometer className="h-4 w-4 text-teal-600" /> Weather & packing
            </h3>
            {plan.weather && (
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {plan.weather.low}°C – {plan.weather.high}°C
              </p>
            )}
            <ul className="mt-3 space-y-2">
              {plan.tips.map((t) => (
                <li key={t} className="flex items-start gap-2 text-sm text-slate-600">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Ready-made packages */}
      <section className="rounded-3xl bg-linear-to-br from-teal-600 to-emerald-700 p-6 text-white sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-2xl font-extrabold">Prefer a ready-made {destination.name} trip?</h3>
            <p className="mt-1 max-w-xl text-teal-50">
              Skip the planning. These packages for {destination.name} match your preferences. View one and book it in a few clicks.
            </p>
          </div>
          <Link
            to={`/packages?destination=${destination.id}`}
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-teal-700 transition hover:bg-teal-50"
          >
            See ready-made packages <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {plan.packages.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {plan.packages.map((r) => (
              <div key={r.package.id} className="flex flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-lg sm:flex-row">
                <img src={r.package.image} alt={r.package.title} className="h-40 w-full object-cover sm:h-auto sm:w-40" />
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold">{r.package.title}</h4>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      {r.score}% match
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {r.package.durationDays} days
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {r.package.rating}
                    </span>
                    <span className="capitalize">{r.package.budgetLevel}</span>
                  </div>
                  <p className="text-xs text-slate-500">{r.reasons[0]}</p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="font-extrabold">{formatNPR(r.package.priceNPR)}</span>
                    <Link
                      to={`/packages/${r.package.id}`}
                      className="rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-teal-700"
                    >
                      View package & book
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
