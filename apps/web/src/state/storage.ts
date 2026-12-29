import { newTrip, type Trip, tripSchema } from "./trip.ts";

const KEY = "park-day-planner:trip";
const STARS_KEY = "park-day-planner:stars";

/** Stored data is untrusted: anything missing or unreadable starts the first-visit setup. */
export function loadTrip(): Trip {
  try {
    const parsed = tripSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return parsed.success ? parsed.data : newTrip;
  } catch {
    return newTrip;
  }
}

/** Private browsing or a full disk must not break the app; it just won't remember. */
export function saveTrip(trip: Trip): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(trip));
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
