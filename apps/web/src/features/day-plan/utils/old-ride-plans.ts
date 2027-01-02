import type { DayEntry } from "../state/my-day.ts";

type OldRidePlan = DayEntry & { placeId: string };

/** Rides used to be planned for a day with no time. Today's stay, as one may be the next stop. */
export const isOldRidePlan = (entry: DayEntry, today: string): entry is OldRidePlan =>
  entry.kind === "ride" &&
  entry.status === "planned" &&
  entry.at === null &&
  entry.day !== today &&
  entry.source !== "suggestion" &&
  entry.placeId !== null;
