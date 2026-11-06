import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, ExternalLink, Menu, Search } from "lucide-react";
import type { User } from "../../types/travel";
import ProfileMenu from "./ProfileMenu";

const SECTION_NAMES: Record<string, string> = {
  "": "Dashboard",
  destinations: "Destinations",
  packages: "Packages",
  bookings: "Bookings",
  enquiries: "Enquiries",
  users: "Users",
  analytics: "Analytics",
  settings: "Settings",
};

/** Turns the current URL into a page title and breadcrumb, so the header always says where you are. */
function pageInfo(pathname: string): { title: string; crumbs: string[] } {
  const parts = pathname.replace(/^\/admin\/?/, "").split("/").filter(Boolean);
  const section = parts[0] ?? "";
  const name = SECTION_NAMES[section] ?? "Admin";
  if (parts.length > 1) {
    return { title: `${name.replace(/s$/, "")} details`, crumbs: ["Admin", name, "Details"] };
  }
  return { title: name, crumbs: section === "" ? ["Admin"] : ["Admin", name] };
}

interface AdminHeaderProps {
  admin: User;
  pending: number;
  onOpenMenu: () => void;
  onLogout: () => void;
}

export default function AdminHeader({ admin, pending, onOpenMenu, onLogout }: AdminHeaderProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { title, crumbs } = pageInfo(pathname);

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/admin/bookings?q=${encodeURIComponent(q)}` : "/admin/bookings");
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          onClick={onOpenMenu}
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-400">{crumbs.join("  /  ")}</p>
          <h1 className="truncate text-lg font-extrabold leading-tight text-slate-900">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <form onSubmit={submitSearch} role="search" className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search bookings"
            placeholder="Search bookings..."
            className="w-56 rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 lg:w-72"
          />
        </form>

        <Link
          to="/admin/bookings?status=pending"
          aria-label={pending > 0 ? `${pending} bookings waiting for action` : "No bookings waiting for action"}
          title={pending > 0 ? `${pending} booking${pending > 1 ? "s" : ""} waiting for action` : "Nothing is waiting for you"}
          className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-teal-300 hover:bg-teal-50"
        >
          <Bell className="h-5 w-5" />
          {pending > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
              {pending > 9 ? "9+" : pending}
            </span>
          )}
        </Link>

        <Link
          to="/"
          className="hidden items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-teal-700 xl:flex"
        >
          View website <ExternalLink className="h-4 w-4" />
        </Link>

        <ProfileMenu admin={admin} onLogout={onLogout} />
      </div>
    </header>
  );
}
