import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import type { User } from "../../types/travel";
import { cn } from "../../utils/cn";
import { ToastProvider } from "./ui/ToastProvider";
import { IS_MOCK_DATA } from "../../services/adminData";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
import { usePendingBookings } from "./usePendingBookings";

const COLLAPSE_KEY = "ghumgham_admin_sidebar_collapsed";

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

function saveCollapsed(value: boolean): void {
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
  } catch {
    /* storage unavailable: the choice just will not be remembered */
  }
}

export default function AdminLayout({ admin }: { admin: User }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const pending = usePendingBookings();

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    saveCollapsed(next);
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar
        admin={admin}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        pending={pending}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleCollapsed={toggleCollapsed}
        onLogout={handleLogout}
      />

      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-20" : "lg:pl-64")}>
        <AdminHeader
          admin={admin}
          pending={pending}
          onOpenMenu={() => setMobileOpen(true)}
          onLogout={handleLogout}
        />

        {IS_MOCK_DATA && (
          <div
            role="status"
            className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 sm:px-6"
          >
            Preview mode: Destinations, Packages, Enquiries and Users show sample data. The Dashboard, Bookings and
            Analytics read your live database.
          </div>
        )}

        <main className="p-4 sm:p-6">
          <ToastProvider>
            <Outlet context={{ admin }} />
          </ToastProvider>
        </main>
      </div>
    </div>
  );
}
