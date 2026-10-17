import type { LucideIcon } from "lucide-react";
import { cn } from "../utils/cn";

interface PreferenceCardProps {
  icon: LucideIcon;
  label: string;
  description?: string;
  selected: boolean;
  onClick: () => void;
}

export default function PreferenceCard({ icon: Icon, label, description, selected, onClick }: PreferenceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-2 rounded-xl border-2 p-4 text-left transition",
        selected ? "border-teal-600 bg-teal-50 shadow-sm" : "border-slate-200 bg-white hover:border-teal-300"
      )}
    >
      <span
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-lg",
          selected ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-500"
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className={cn("font-semibold", selected ? "text-teal-800" : "text-slate-800")}>{label}</span>
      {description && <span className="text-xs text-slate-500">{description}</span>}
    </button>
  );
}
