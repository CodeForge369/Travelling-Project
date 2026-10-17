import { CheckCircle2 } from "lucide-react";

export default function WhyMatch({ reasons }: { reasons: string[] }) {
  return (
    <ul className="space-y-1.5">
      {reasons.map((reason, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          {reason}
        </li>
      ))}
    </ul>
  );
}
