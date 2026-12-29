import { sampleTrip, type Trip, tripSchema } from "./trip.ts";

const KEY = "park-day-planner:sample-trip";
const STARS_KEY = "park-day-planner:stars";

/** Stored data is untrusted: anything unreadable or from an old version falls back to the sample. */
export function loadTrip(): Trip {
  try {
    const parsed = tripSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return parsed.success ? parsed.data : sampleTrip;
  } catch {
    return sampleTrip;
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
