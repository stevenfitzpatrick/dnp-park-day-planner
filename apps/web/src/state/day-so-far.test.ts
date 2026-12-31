import { parisTimeToInstant } from "@planner/planning-engine";
import { expect, it } from "vitest";
import { daySoFar } from "./day-so-far.ts";
import type { DayEntry } from "./my-day.ts";
import { sampleTrip } from "./trip.ts";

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
  ...change,
});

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
  const day = daySoFar(entries, [dinner], DAY, at("15:00"));
  expect(day).toMatchObject({
    doneRideIds: ["late", "early", "untimed"],
    plannedIds: ["chosen", "lunch", "dinner"],
    ateAt: [at("12:30")],
    plans: [{ title: "parade", areaId: "unknown" }, { id: "dinner" }],
    lastRideId: "late",
  });
  expect(day.plans).toHaveLength(2);
});
