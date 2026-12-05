import { Loader2, WifiOff } from "lucide-react";
import { cn } from "../utils/cn";

interface CatalogStatusProps {
  status: "loading" | "ready" | "error";
  error?: string | null;
  onRetry?: () => void;
  /** smaller version for a section inside a page */
  compact?: boolean;
  label?: string;
}

/** Shown instead of a page (or section) while the data loads, or when the server cannot be reached. */
export default function CatalogStatus({ status, error, onRetry, compact = false, label = "Loading..." }: CatalogStatusProps) {
  if (status === "ready") return null;

  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "py-12" : "py-32")}>
      {status === "loading" ? (
        <>
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          <p className="mt-3 text-sm font-medium text-slate-500">{label}</p>
        </>
      ) : (
        <>
          <WifiOff className="h-8 w-8 text-slate-400" />
          <p className="mt-3 max-w-sm text-sm font-medium text-slate-600">{error ?? "Something went wrong while loading."}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-teal-700"
            >
              Try again
            </button>
          )}
        </>
      )}
    </div>
  );
}
