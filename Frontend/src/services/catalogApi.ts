import type { Destination, TravelPackage } from "../types/travel";

const BASE_URL = "http://127.0.0.1:8000";

/** Fired by the admin screens after a destination/package is saved, so customer pages reload straight away. */
export const CATALOG_CHANGED_EVENT = "catalog:changed";

export interface CatalogSnapshot {
  destinations: Destination[];
  packages: TravelPackage[];
}

async function getJson<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`);
  } catch {
    throw new Error("Cannot reach the server. Check that the backend is running and try again.");
  }
  if (!res.ok) {
    throw new Error(`The server returned an error (${res.status}). Please try again.`);
  }
  return (await res.json()) as T;
}

/** Everything customers can see right now: only destinations/packages an admin has not hidden. */
export async function fetchCatalog(): Promise<CatalogSnapshot> {
  const [d, p] = await Promise.all([
    getJson<{ destinations: Destination[] }>("/destinations/"),
    getJson<{ packages: TravelPackage[] }>("/packages/"),
  ]);
  return { destinations: d.destinations, packages: p.packages };
}
