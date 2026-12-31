import { daysBetween } from "@planner/planning-engine";
import type { TripDates } from "../../state/trip.ts";

export const sleepsUntil = ({ first }: TripDates, today: string): number =>
  daysBetween(today, first);

/** Null before the trip, when the countdown tiles say it instead. */
export function tripCheer({ first, last }: TripDates, today: string): string | null {
  const sleeps = daysBetween(today, first);
  if (sleeps > 0) return null;
  if (daysBetween(today, last) < 0) return "What a trip! Where to next?";
  if (first === last) return "Today's the day. Have a magical time!";
  return `Day ${1 - sleeps} of ${daysBetween(first, last) + 1}. Have a magical day!`;
}
