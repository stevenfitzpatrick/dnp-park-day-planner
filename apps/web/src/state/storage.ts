import { newTrip, type Trip, tripSchema } from "./trip.ts";

export const TRIP_KEY = "park-day-planner:trip";
export const THEME_KEY = "park-day-planner:theme";
const STARS_KEY = "park-day-planner:stars";
const TRIP_OFFER_KEY = "park-day-planner:asked-to-start-trip";

export type Theme = "light" | "dark";

const withoutAdultHeights = (trip: Trip): Trip => ({
  ...trip,
  plan: {
    ...trip.plan,
    party: trip.plan.party.map((m) => (m.kind === "adult" ? { ...m, heightCm: null } : m)),
  },
});

/** Stored data is untrusted: anything missing or unreadable counts as having no trip. */
export function loadTrip(): Trip {
  try {
    const parsed = tripSchema.safeParse(JSON.parse(localStorage.getItem(TRIP_KEY) ?? "null"));
    return parsed.success ? withoutAdultHeights(parsed.data) : newTrip;
  } catch {
    return newTrip;
  }
}

/** Private browsing or a full disk must not break the app; it just won't remember. */
export function saveTrip(trip: Trip): void {
  try {
    localStorage.setItem(TRIP_KEY, JSON.stringify(trip));
  } catch {
    // Nothing useful to do.
  }
}

export function loadStarsPaused(): boolean {
  try {
    return localStorage.getItem(STARS_KEY) === "paused";
  } catch {
    return false;
  }
}

export function saveStarsPaused(paused: boolean): void {
  try {
    localStorage.setItem(STARS_KEY, paused ? "paused" : "moving");
  } catch {
    return;
  }
}

export function loadTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme | null): void {
  try {
    if (theme) localStorage.setItem(THEME_KEY, theme);
    else localStorage.removeItem(THEME_KEY);
  } catch {
    return;
  }
}

export function wasAskedToStartTrip(): boolean {
  try {
    return localStorage.getItem(TRIP_OFFER_KEY) === "yes";
  } catch {
    return true;
  }
}

export function rememberAskedToStartTrip(): void {
  try {
    localStorage.setItem(TRIP_OFFER_KEY, "yes");
  } catch {
    return;
  }
}
