import { expect, it } from "vitest";
import type { Booking } from "@/features/trips/utils/trip.ts";
import type { DayEntry } from "../state/my-day.ts";
import { dayPlan } from "./day-plan.ts";

const DAY = "2030-07-05";
const at = (time: string) => `${DAY}T${time}:00.000Z`;
const entry = (name: string, time: string | null, status: DayEntry["status"]): DayEntry => ({
  id: name,
  day: DAY,
  at: time && at(time),
  kind: "other",
  status,
  placeId: null,
  name,
  source: "manual",
});
const booking = (title: string, time: string): Booking => ({
  id: title,
  title,
  kind: "meal",
  placeId: "x",
  areaId: "x",
  startsAt: at(time),
  durationMinutes: 60,
  arrivalBufferMinutes: 10,
  partySize: null,
});
const names = (entries: DayEntry[], bookings: Booking[], now: string, attended: string[] = []) => {
  const { done, ahead } = dayPlan(entries, bookings, attended, DAY, at(now), []);
  return { done: done.map(({ name }) => name), ahead: ahead.map(({ name }) => name) };
};

it("puts entries and bookings in one order, with untimed plans last", () => {
  const entries = [
    entry("Snack", null, "planned"),
    entry("Parade", "15:00", "planned"),
    entry("Ride", "09:00", "done"),
  ];
  expect(names(entries, [booking("Lunch", "12:00")], "10:00")).toEqual({
    done: ["Ride"],
    ahead: ["Lunch", "Parade", "Snack"],
  });
});

it("counts plans and bookings as done once they are over, not when they start", () => {
  const entries = [entry("Parade", "15:00", "planned")];
  const bookings = [booking("Lunch", "14:30")];
  expect(names(entries, bookings, "15:10").ahead).toEqual(["Lunch", "Parade"]);
  expect(names(entries, bookings, "15:30").done).toEqual(["Lunch", "Parade"]);
});

it("counts a show as done after its real length, or 30 minutes when that is unknown", () => {
  const plan: DayEntry = { ...entry("Parade", "15:00", "planned"), kind: "show", placeId: "P1" };
  const isDoneAt = (now: string, durationMinutes: number | null) => {
    const parade = {
      code: "P1",
      kind: "parade" as const,
      name: "Parade",
      park: null,
      startsAt: at("15:00"),
      durationMinutes,
    };
    return dayPlan([plan], [], [], DAY, at(now), [parade]).done.length === 1;
  };
  expect(isDoneAt("15:19", 20)).toBe(false);
  expect(isDoneAt("15:20", 20)).toBe(true);
  expect(isDoneAt("15:29", null)).toBe(false);
  expect(isDoneAt("15:30", null)).toBe(true);
});

it("counts a booking already attended, and leaves other days out", () => {
  const tomorrow = { ...entry("Tomorrow", null, "planned"), day: "2030-07-06" };
  expect(names([tomorrow], [booking("Lunch", "14:30")], "10:00", ["Lunch"])).toEqual({
    done: ["Lunch"],
    ahead: [],
  });
});
