import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { adminFetch, BOOKINGS_CHANGED_EVENT, type DashboardData } from "../../services/adminApi";

const REFRESH_MS = 60000;

/**
 * How many bookings are waiting for the admin's decision. Used for the badges in the sidebar and header.
 * Refreshes when the admin moves between pages, when the tab regains focus, once a minute,
 * and straight after a booking status is changed.
 */
export function usePendingBookings(): number {
  const [count, setCount] = useState(0);
  const { pathname } = useLocation();

  const refresh = useCallback(() => {
    adminFetch<DashboardData>("/admin/dashboard")
      .then((data) => setCount(data.totals.pendingBookings))
      .catch(() => {
        /* keep the last known number */
      });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    const timer = window.setInterval(refresh, REFRESH_MS);
    window.addEventListener("focus", refresh);
    window.addEventListener(BOOKINGS_CHANGED_EVENT, refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, refresh);
    };
  }, [refresh]);

  return count;
}
