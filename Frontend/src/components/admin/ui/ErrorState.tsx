import { RefreshCcw, TriangleAlert } from "lucide-react";

export default function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
        <TriangleAlert className="h-6 w-6" />
      </span>
      <p className="font-bold text-slate-800">Something went wrong</p>
      <p className="max-w-sm text-sm text-slate-500">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
      >
        <RefreshCcw className="h-4 w-4" /> Retry
      </button>
    </div>
  );
}
