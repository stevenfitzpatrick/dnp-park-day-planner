import { parisTimeToInstant } from "@planner/planning-engine";
import { expect, it } from "vitest";
import { sampleTrip } from "@/features/trips/utils/trip.ts";
import type { DayEntry } from "../state/my-day.ts";
import { daySoFar } from "./day-so-far.ts";

const DAY = "2030-01-05";
const at = (time: string) => parisTimeToInstant(DAY, time);
const entry = (id: string, change: Partial<DayEntry>): DayEntry => ({
  id,
  day: DAY,
  at: at("12:00"),
  kind: "ride",
  status: "done",
  placeId: id,
  name: id,
  source: "manual",
  ...change,
});

const parade = {
  code: "parade",
  kind: "parade" as const,
  name: "Parade",
  park: null,
  startsAt: at("17:00"),
  durationMinutes: 20,
};
const nothing = { entryId: null, finishedBookingIds: [] };

it("tells the planner what is done, eaten and still to come", () => {
  const [lunch] = sampleTrip.plan.bookings;
  if (!lunch) throw new Error("No booking");
  const dinner = { ...lunch, id: "dinner", startsAt: at("19:00") };
  const entries = [
    entry("late", { at: at("14:00") }),
    entry("early", { at: at("10:00") }),
    entry("untimed", { at: null }),
    entry("yesterday", { day: "2030-01-04" }),
    entry("snack", { kind: "meal", at: at("12:30") }),
    entry("parade", { kind: "show", status: "planned", at: at("17:00") }),
    entry("chosen", { status: "planned", at: null }),
    entry("some time", { kind: "meal", status: "planned", at: null }),
  ];
  const day = daySoFar(entries, [dinner], DAY, at("15:00"), nothing, [parade]);
  expect(day).toMatchObject({
    doneRideIds: ["late", "early", "untimed"],
    plannedIds: ["chosen", "lunch", "dinner"],
    ateAt: [at("12:30")],
    plans: [{ title: "parade", areaId: "unknown", durationMinutes: 20 }, { id: "dinner" }],
    lastRideId: "late",
  });
  expect(day.plans).toHaveLength(2);
});

it("passes on what was chosen until it is done, and drops a booking ticked off early", () => {
  const entries = [
    entry("ride", { status: "planned", at: null, placeId: "big-ride" }),
    entry("show", { kind: "show", status: "planned", at: at("17:00") }),
    entry("done", {}),
  ];
  const chosen = (entryId: string) =>
    daySoFar(entries, [], DAY, at("15:00"), { ...nothing, entryId }, []).chosen;
  expect(chosen("ride")).toEqual({ entryId: "ride", id: "big-ride" });
  expect(chosen("show")).toEqual({ entryId: "show", id: "show" });
  expect(chosen("done")).toBeNull();
  expect(chosen("removed")).toBeNull();

  const [booking] = sampleTrip.plan.bookings;
  if (!booking) throw new Error("No booking");
  const lunch = { ...booking, startsAt: at("14:45") };
  const finished = { ...nothing, finishedBookingIds: [lunch.id] };
  expect(daySoFar([], [lunch], DAY, at("15:00"), nothing, [parade]).plans).toEqual([lunch]);
  expect(daySoFar([], [lunch], DAY, at("15:00"), finished, []).plans).toEqual([]);
});
