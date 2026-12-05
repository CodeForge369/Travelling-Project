import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CATALOG_CHANGED_EVENT, fetchCatalog, type CatalogSnapshot } from "../services/catalogApi";
import type { Destination, TravelPackage } from "../types/travel";

type CatalogStatus = "loading" | "ready" | "error";

interface CatalogContextValue {
  destinations: Destination[];
  packages: TravelPackage[];
  status: CatalogStatus;
  error: string | null;
  /** Loads the newest data from the backend. Resolves with it, rejects if the server cannot be reached. */
  reload: () => Promise<CatalogSnapshot>;
  /** Same as reload, for a "Try again" button: never throws. */
  retry: () => void;
  getDestinationById: (id: string) => Destination | undefined;
  getPackageById: (id: string) => TravelPackage | undefined;
}

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

/** When the tab comes back into view, refresh if the data is older than this. */
const REFRESH_AFTER_MS = 30_000;

const NO_DESTINATIONS: Destination[] = [];
const NO_PACKAGES: TravelPackage[] = [];

/**
 * Loads the destinations and packages from the backend (the database) once, and keeps them fresh.
 * Every customer page reads from here instead of the old files in src/data, so an admin change
 * (new price, hidden package, new destination) shows up for customers.
 */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<CatalogSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastLoadedAt = useRef(0);
  const inFlight = useRef<Promise<CatalogSnapshot> | null>(null);

  const reload = useCallback((): Promise<CatalogSnapshot> => {
    if (inFlight.current) return inFlight.current; // never run two requests at once
    setError(null); // a retry shows the loading state again
    const request = (async () => {
      try {
        const snapshot = await fetchCatalog();
        setData(snapshot);
        setError(null);
        lastLoadedAt.current = Date.now();
        return snapshot;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load the catalog.");
        throw e;
      } finally {
        inFlight.current = null;
      }
    })();
    inFlight.current = request;
    return request;
  }, []);

  const retry = useCallback(() => {
    reload().catch(() => {
      /* the error is kept in state and shown by the page */
    });
  }, [reload]);

  // first load
  useEffect(() => {
    reload().catch(() => {
      /* the error is kept in state and shown by the page */
    });
  }, [reload]);

  // refresh when the visitor comes back to the tab, so they see the admin's latest changes
  useEffect(() => {
    const refreshIfStale = () => {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastLoadedAt.current < REFRESH_AFTER_MS) return;
      reload().catch(() => {
        /* keep showing the data we already have */
      });
    };
    window.addEventListener("focus", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);
    return () => {
      window.removeEventListener("focus", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
    };
  }, [reload]);

  // an admin saved a change in this browser: reload right away instead of waiting
  useEffect(() => {
    window.addEventListener(CATALOG_CHANGED_EVENT, retry);
    return () => window.removeEventListener(CATALOG_CHANGED_EVENT, retry);
  }, [retry]);

  const value = useMemo<CatalogContextValue>(() => {
    const destinations = data?.destinations ?? NO_DESTINATIONS;
    const packages = data?.packages ?? NO_PACKAGES;
    return {
      destinations,
      packages,
      status: data ? "ready" : error ? "error" : "loading",
      error,
      reload,
      retry,
      getDestinationById: (id) => destinations.find((d) => d.id === id),
      getPackageById: (id) => packages.find((p) => p.id === id),
    };
  }, [data, error, reload, retry]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return ctx;
}
