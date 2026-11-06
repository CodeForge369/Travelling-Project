import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Mountain, Menu, X, User as UserIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ProfileDrawer from "./ProfileDrawer";
import NotificationBell from "./NotificationBell";
import { cn } from "../utils/cn";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/destinations", label: "Destinations" },
  { to: "/packages", label: "Packages" },
  { to: "/build-trip", label: "Build My Trip" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { currentUser, isAuthenticated } = useAuth();
  // The Admin link is only a shortcut. The server decides who can actually open /admin.
  const links = currentUser?.role === "admin" ? [...NAV_LINKS, { to: "/admin", label: "Admin" }] : NAV_LINKS;

  const initials = currentUser?.fullName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-linear-to-br from-teal-500 to-emerald-700">
              <Mountain className="h-5 w-5 text-white" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">GhumGham</span>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3.5 py-2 text-sm font-semibold transition",
                    isActive ? "bg-teal-50 text-teal-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            {isAuthenticated && <NotificationBell onOpenBookings={() => setProfileOpen(true)} />}
            {isAuthenticated ? (
              <button
                onClick={() => setProfileOpen(true)}
                className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 transition hover:border-teal-300 hover:bg-teal-50"
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: currentUser?.avatarColor }}
                >
                  {initials}
                </span>
                <span className="text-sm font-semibold text-slate-700">{currentUser?.fullName.split(" ")[0]}</span>
              </button>
            ) : (
              <>
                <Link to="/login" className="text-sm font-semibold text-slate-600 hover:text-slate-900">
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            {isAuthenticated && <NotificationBell onOpenBookings={() => setProfileOpen(true)} />}
            {isAuthenticated && (
              <button
                onClick={() => setProfileOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: currentUser?.avatarColor }}
              >
                {initials}
              </button>
            )}
            <button
              onClick={() => setMobileOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-6 py-4 lg:hidden">
            <div className="flex flex-col gap-1">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === "/"}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "rounded-lg px-3.5 py-2.5 text-sm font-semibold",
                      isActive ? "bg-teal-50 text-teal-700" : "text-slate-600 hover:bg-slate-100"
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
                {isAuthenticated ? (
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      setProfileOpen(true);
                    }}
                    className="flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <UserIcon className="h-4 w-4" /> My Profile
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3.5 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Log In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg bg-teal-600 px-3.5 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-700"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <ProfileDrawer isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}
