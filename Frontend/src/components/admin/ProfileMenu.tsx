import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ExternalLink, LogOut, Settings } from "lucide-react";
import type { User } from "../../types/travel";
import { cn } from "../../utils/cn";

function initialsOf(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** The avatar button in the header: opens a menu with profile, website and logout. */
export default function ProfileMenu({ admin, onLogout }: { admin: User; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:bg-slate-50 focus:outline-none";

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-2 rounded-full border border-transparent py-1 pl-1 pr-2 transition hover:border-slate-200 hover:bg-slate-50"
      >
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ backgroundColor: admin.avatarColor }}
        >
          {initialsOf(admin.fullName)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-semibold leading-tight text-slate-800">{admin.fullName}</span>
          <span className="block text-xs text-slate-400">Administrator</span>
        </span>
        <ChevronDown className={cn("hidden h-4 w-4 text-slate-400 transition sm:block", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="truncate text-sm font-bold text-slate-900">{admin.fullName}</p>
            <p className="truncate text-xs text-slate-500">{admin.email}</p>
            <span className="mt-2 inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 ring-1 ring-teal-200">
              Administrator
            </span>
          </div>

          <Link to="/admin/settings" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <Settings className="h-4 w-4 text-slate-400" /> Profile &amp; settings
          </Link>
          <Link to="/" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
            <ExternalLink className="h-4 w-4 text-slate-400" /> View website
          </Link>

          <div className="border-t border-slate-100">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className={cn(itemClass, "text-red-600 hover:bg-red-50 focus:bg-red-50")}
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
