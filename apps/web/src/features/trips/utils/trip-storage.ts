import { TRIP_KEY } from "@/services/storage.ts";
import { newTrip, type Trip, tripSchema } from "./trip.ts";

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
