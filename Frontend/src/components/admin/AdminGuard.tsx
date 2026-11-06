import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import type { User } from "../../types/travel";
import { AdminApiError, adminFetch, hasToken } from "../../services/adminApi";
import AdminLayout from "./AdminLayout";

type GuardState =
  | { status: "checking" }
  | { status: "login" }
  | { status: "denied" }
  | { status: "error" }
  | { status: "ok"; admin: User };

/**
 * Protects every /admin page.
 * The browser never decides who is an admin: this asks the server (GET /admin/me), and the server
 * answers 401 (not logged in) or 403 (not an admin). The same check protects every admin API route.
 */
export default function AdminGuard() {
  const location = useLocation();
  const [state, setState] = useState<GuardState>(() => (hasToken() ? { status: "checking" } : { status: "login" }));

  useEffect(() => {
    if (!hasToken()) return;
    let cancelled = false;

    adminFetch<User>("/admin/me")
      .then((admin) => {
        if (!cancelled) setState({ status: "ok", admin });
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof AdminApiError) {
          setState({ status: err.status === 401 ? "login" : "denied" });
        } else {
          setState({ status: "error" });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" aria-label="Checking admin access" />
      </div>
    );
  }

  if (state.status === "login") {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (state.status === "denied" || state.status === "error") {
    const denied = state.status === "denied";
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
          {denied ? "Access denied" : "Could not check admin access"}
        </h1>
        <p className="mt-2 max-w-md text-slate-500">
          {denied
            ? "This area is for GhumGham administrators only."
            : "The server could not be reached. Make sure the backend is running, then try again."}
        </p>
        <Link
          to="/"
          className="mt-6 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700"
        >
          Back to the website
        </Link>
      </div>
    );
  }

  return <AdminLayout admin={state.admin} />;
}
