import { useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import Modal from "./Modal";
import { cn } from "../../../utils/cn";

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "primary",
  requireReason = false,
  reasonLabel = "Reason",
  loading = false,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  tone?: "primary" | "danger";
  requireReason?: boolean;
  reasonLabel?: string;
  loading?: boolean;
}) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);

  const reasonInvalid = requireReason && reason.trim().length === 0;

  const handleConfirm = () => {
    setTouched(true);
    if (reasonInvalid) return;
    onConfirm(requireReason ? reason.trim() : undefined);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className={cn(
              "flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60",
              tone === "danger" ? "bg-red-600 hover:bg-red-700" : "bg-teal-600 hover:bg-teal-700"
            )}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex gap-3">
        <TriangleAlert className={cn("mt-0.5 h-5 w-5 shrink-0", tone === "danger" ? "text-red-600" : "text-teal-600")} />
        <div className="w-full">
          {description && <p className="text-sm text-slate-600">{description}</p>}
          {requireReason && (
            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor="confirm-reason">
                {reasonLabel}
              </label>
              <textarea
                id="confirm-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className={cn(
                  "w-full rounded-xl border bg-white px-4 py-2.5 text-sm shadow-sm transition focus:outline-none focus:ring-2",
                  touched && reasonInvalid
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500/30"
                    : "border-slate-300 focus:border-teal-500 focus:ring-teal-500/30"
                )}
              />
              {touched && reasonInvalid && <p className="mt-1 text-xs font-semibold text-red-600">A reason is required.</p>}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
