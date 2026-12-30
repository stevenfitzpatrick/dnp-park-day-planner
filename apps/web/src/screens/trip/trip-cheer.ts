import { daysBetween } from "@planner/planning-engine";
import type { TripDates } from "../../state/trip.ts";

export function tripCheer({ first, last }: TripDates, today: string): string {
  const sleeps = daysBetween(today, first);
  if (sleeps > 1) return `${sleeps} sleeps until the magic begins!`;
  if (sleeps === 1) return "Just one more sleep!";
  if (daysBetween(today, last) < 0) return "What a trip! Where to next?";
  if (first === last) return "Today's the day. Have a magical time!";
  return `Day ${1 - sleeps} of ${daysBetween(first, last) + 1}. Have a magical day!`;
}
