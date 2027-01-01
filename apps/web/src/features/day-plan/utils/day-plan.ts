import { addMinutes, type Instant, parisDate, toMs } from "@planner/planning-engine";
import type { Booking } from "@/features/trips/utils/trip.ts";
import { bookingProgress } from "@/services/themeparks/day-times.ts";
import type { Performance } from "@/services/themeparks/performances.ts";
import type { DayEntry } from "../state/my-day.ts";

const ASSUMED_MINUTES = 30;

export function plannedMinutes({ kind, placeId }: DayEntry, performances: Performance[]): number {
  const known = performances.find(
    ({ code, durationMinutes }) => code === placeId && durationMinutes !== null,
  );
  return (kind === "show" ? known?.durationMinutes : null) ?? ASSUMED_MINUTES;
}

export type DayItem = {
  id: string;
  name: string;
  at: Instant | null;
  kind: DayEntry["kind"];
  state: "done" | "planned" | "booked";
} & ({ entry: DayEntry; booking?: never } | { booking: Booking; entry?: never });

export type DayPlan = { done: DayItem[]; ahead: DayItem[] };

const kindOfBooking: Record<Booking["kind"], DayEntry["kind"]> = {
  meal: "meal",
  "character-meal": "meal",
  show: "show",
  fireworks: "show",
  "character-meet": "other",
  "premier-access": "ride",
};

const isOver = (startsAt: Instant, minutes: number, now: Instant) =>
  toMs(now) >= toMs(addMinutes(startsAt, minutes));

const byTime = (a: DayItem, b: DayItem) =>
  (a.at === null ? Number.POSITIVE_INFINITY : toMs(a.at)) -
    (b.at === null ? Number.POSITIVE_INFINITY : toMs(b.at)) || 0;

/**
 * A person's own entries and the trip's bookings for one day, in order. Once something planned for a
 * set time is over it counts as done, so nobody has to tick it off.
 */
export function dayPlan(
  entries: DayEntry[],
  bookings: Booking[],
  attendedBookingIds: string[],
  day: string,
  now: Instant,
  performances: Performance[],
): DayPlan {
  const items: DayItem[] = [
    ...entries
      .filter((entry) => entry.day === day)
      .map((entry): DayItem => {
        const { id, name, at, kind, status } = entry;
        const isDone =
          status === "done" ||
          (at !== null && isOver(at, plannedMinutes(entry, performances), now));
        return { id, name, at, kind, entry, state: isDone ? "done" : "planned" };
      }),
    ...bookings
      .filter(({ startsAt }) => parisDate(startsAt) === day)
      .map((booking): DayItem => {
        const { id, title: name, startsAt: at, kind } = booking;
        const isDone = attendedBookingIds.includes(id) || bookingProgress(booking, now) === "over";
        return {
          id,
          name,
          at,
          kind: kindOfBooking[kind],
          booking,
          state: isDone ? "done" : "booked",
        };
      }),
  ].toSorted(byTime);
  return {
    done: items.filter(({ state }) => state === "done"),
    ahead: items.filter(({ state }) => state !== "done"),
  };
}
