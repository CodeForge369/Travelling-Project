import { Check } from "lucide-react";
import { cn } from "../utils/cn";

interface ProgressIndicatorProps {
  steps: string[];
  currentStep: number;
}

export default function ProgressIndicator({ steps, currentStep }: ProgressIndicatorProps) {
  return (
    <div className="flex items-center justify-between">
      {steps.map((step, i) => {
        const stepNum = i + 1;
        const isDone = stepNum < currentStep;
        const isActive = stepNum === currentStep;
        return (
          <div key={step} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-2">
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold transition",
                  isDone && "border-teal-600 bg-teal-600 text-white",
                  isActive && "border-teal-600 bg-white text-teal-600",
                  !isDone && !isActive && "border-slate-300 bg-white text-slate-400"
                )}
              >
                {isDone ? <Check className="h-4 w-4" /> : stepNum}
              </div>
              <span
                className={cn(
                  "hidden text-xs font-medium sm:block",
                  isActive || isDone ? "text-slate-800" : "text-slate-400"
                )}
              >
                {step}
              </span>
            </div>
            {stepNum !== steps.length && (
              <div className={cn("mx-2 h-0.5 flex-1 rounded", isDone ? "bg-teal-600" : "bg-slate-200")} />
            )}
          </div>
        );
      })}
    </div>
  );
}
