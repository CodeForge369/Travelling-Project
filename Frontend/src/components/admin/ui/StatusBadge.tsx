import { cn } from "../../../utils/cn";

export type BadgeStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "contacted"
  | "closed"
  | "active"
  | "inactive"
  | "admin"
  | "user";

const STYLES: Record<BadgeStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  confirmed: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
  completed: "bg-teal-50 text-teal-700 ring-1 ring-teal-200",
  contacted: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  closed: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
  active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  inactive: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
  admin: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
  user: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
};

export default function StatusBadge({ status, label }: { status: BadgeStatus; label?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold capitalize", STYLES[status])}>
      {label ?? status}
    </span>
  );
}
