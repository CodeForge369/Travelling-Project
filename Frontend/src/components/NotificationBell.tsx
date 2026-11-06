import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CalendarCheck, CheckCircle2, Info, Loader2, XCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBookings } from "../context/BookingContext";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationsApi";
import type { UserNotification } from "../types/notification";
import { cn } from "../utils/cn";

const POLL_MS = 30000;

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

function NotificationIcon({ type }: { type: string }) {
  if (type === "booking_confirmed") return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
  if (type === "booking_cancelled") return <XCircle className="h-5 w-5 text-red-600" />;
  if (type === "booking_completed") return <CalendarCheck className="h-5 w-5 text-teal-600" />;
  return <Info className="h-5 w-5 text-slate-500" />;
}

/**
 * The bell in the navbar. Customers are told here when the team confirms, cancels or completes a booking.
 * It checks for news every 30 seconds and whenever the browser tab regains focus.
 */
export default function NotificationBell({ onOpenBookings }: { onOpenBookings?: () => void }) {
  const { currentUser, isAuthenticated } = useAuth();
  const { loadBookings } = useBookings();
  const [items, setItems] = useState<UserNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  // undefined = nothing fetched yet, null = fetched and empty, string = id of the newest notification
  const newestSeen = useRef<string | null | undefined>(undefined);
  const userId = currentUser?.id;

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await getNotifications();
      const newest = data.notifications[0]?.id ?? null;
      // Something new arrived since the last check, so the customer's booking list is out of date: reload it.
      if (newestSeen.current !== undefined && newestSeen.current !== newest) {
        void loadBookings(userId);
      }
      newestSeen.current = newest;
      setItems(data.notifications);
      setUnread(data.unreadCount);
      setLoaded(true);
    } catch {
      /* offline or logged out: keep showing what we already have */
    }
  }, [userId, loadBookings]);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;
    newestSeen.current = undefined;
    void refresh();
    const timer = window.setInterval(() => void refresh(), POLL_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [isAuthenticated, userId, refresh]);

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

  if (!isAuthenticated) return null;

  const toggle = () => {
    if (!open) void refresh();
    setOpen(!open);
  };

  const openItem = async (note: UserNotification) => {
    setOpen(false);
    onOpenBookings?.();
    if (!note.isRead) {
      setItems((prev) => prev.map((n) => (n.id === note.id ? { ...n, isRead: true } : n)));
      setUnread((count) => Math.max(0, count - 1));
      try {
        await markNotificationRead(note.id);
      } catch {
        void refresh();
      }
    }
  };

  const markAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    try {
      await markAllNotificationsRead();
    } catch {
      void refresh();
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-teal-300 hover:bg-teal-50"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-slate-900">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-xs font-semibold text-teal-600 hover:text-teal-800">
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {!loaded ? (
              <div className="flex justify-center px-4 py-8">
                <Loader2 className="h-5 w-5 animate-spin text-slate-300" aria-label="Loading notifications" />
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-400">
                No notifications yet. We will tell you here when your booking status changes.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((note) => (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => openItem(note)}
                      className={cn(
                        "flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50",
                        !note.isRead && "bg-teal-50/60"
                      )}
                    >
                      <span className="mt-0.5 shrink-0">
                        <NotificationIcon type={note.type} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{note.title}</span>
                          {!note.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-600" aria-label="Unread" />}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-600">{note.message}</span>
                        <span className="mt-1 block text-[11px] font-medium text-slate-400">{timeAgo(note.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
