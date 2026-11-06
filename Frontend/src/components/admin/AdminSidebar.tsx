import { Link, NavLink } from "react-router-dom";
import {
  BarChart3,
  CalendarCheck,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Map,
  MessageSquare,
  Mountain,
  Package,
  Settings,
  Users,
  X,
} from "lucide-react";
import type { User } from "../../types/travel";
import { cn } from "../../utils/cn";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  /** Show the number of bookings waiting for action */
  pendingBadge?: boolean;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Overview", items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true }] },
  {
    label: "Manage",
    items: [
      { to: "/admin/bookings", label: "Bookings", icon: CalendarCheck, pendingBadge: true },
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/destinations", label: "Destinations", icon: Map },
      { to: "/admin/packages", label: "Packages", icon: Package },
      { to: "/admin/enquiries", label: "Enquiries", icon: MessageSquare },
    ],
  },
  { label: "Insights", items: [{ to: "/admin/analytics", label: "Analytics", icon: BarChart3 }] },
  { label: "Account", items: [{ to: "/admin/settings", label: "Settings", icon: Settings }] },
];

interface AdminSidebarProps {
  admin: User;
  collapsed: boolean;
  mobileOpen: boolean;
  pending: number;
  onCloseMobile: () => void;
  onToggleCollapsed: () => void;
  onLogout: () => void;
}

export default function AdminSidebar({
  admin,
  collapsed,
  mobileOpen,
  pending,
  onCloseMobile,
  onToggleCollapsed,
  onLogout,
}: AdminSidebarProps) {
  // On desktop the labels disappear when collapsed. The mobile drawer is always full width.
  const hide = collapsed ? "lg:hidden" : "";
  const initials = admin.fullName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-200 transition-all duration-200 lg:translate-x-0",
          collapsed && "lg:w-20",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className={cn("flex items-center justify-between px-5 py-4", collapsed && "lg:justify-center lg:px-0")}>
          <Link to="/admin" className="flex items-center gap-2" onClick={onCloseMobile}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-teal-400 to-emerald-600">
              <Mountain className="h-5 w-5 text-white" />
            </span>
            <span className={hide}>
              <span className="block text-base font-extrabold leading-tight text-white">GhumGham</span>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-teal-300">Admin</span>
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            onClick={onCloseMobile}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          className="min-h-0 flex-1 overflow-y-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Admin navigation"
        >
          {NAV_GROUPS.map((group, index) => (
            <div key={group.label}>
              <p
                className={cn(
                  "px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500",
                  index === 0 ? "pt-1" : "pt-4",
                  hide
                )}
              >
                {group.label}
              </p>
              {collapsed && index > 0 && <div className="mx-3 my-2 hidden border-t border-slate-800 lg:block" />}
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition",
                        collapsed && "lg:justify-center lg:px-0",
                        isActive
                          ? "bg-teal-600 text-white shadow-sm"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      )
                    }
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className={cn("flex-1 truncate", hide)}>{item.label}</span>
                    {item.pendingBadge && pending > 0 && (
                      <>
                        <span
                          className={cn(
                            "rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white",
                            hide
                          )}
                          aria-label={`${pending} pending`}
                        >
                          {pending > 99 ? "99+" : pending}
                        </span>
                        {collapsed && (
                          <span className="absolute right-3 top-2 hidden h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-slate-900 lg:block" />
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <div className={cn("flex items-center gap-3 rounded-lg px-2 py-1.5", collapsed && "lg:flex-col lg:px-0")}>
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: admin.avatarColor }}
            >
              {initials}
            </span>
            <span className={cn("min-w-0 flex-1", hide)}>
              <span className="block truncate text-sm font-semibold text-white">{admin.fullName}</span>
              <span className="block truncate text-xs text-slate-400">{admin.email}</span>
            </span>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              title="Logout"
              className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>

          <div className={cn("mt-1 flex gap-1", collapsed && "lg:flex-col")}>
            <Link
              to="/"
              onClick={onCloseMobile}
              title="Back to website"
              className="flex flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              <span className={hide}>Website</span>
            </Link>
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-slate-400 transition hover:bg-slate-800 hover:text-white lg:flex"
            >
              {collapsed ? <ChevronsRight className="h-4 w-4 shrink-0" /> : <ChevronsLeft className="h-4 w-4 shrink-0" />}
              <span className={hide}>Collapse</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
