import { parisDate } from "@planner/planning-engine";
import { dayEntrySchema, planSchema } from "@planner/trip";
import { expect, test } from "vitest";
import { type Saved, visitors } from "./visitors.ts";

const NOW = "2030-06-04T11:30:00.000Z";

const savedBy = (momentId: string): Saved => {
  const moments = visitors.flatMap(({ moments }) => moments);
  const saved = moments.find(({ id }) => id === momentId)?.saved?.(NOW);
  if (!saved) throw new Error(`Nothing saved by ${momentId}`);
  return saved;
};

const datesOf = (momentId: string) => savedBy(momentId).trips.map(({ dates }) => dates);

test("each visitor's trip falls where their story says", () => {
  expect(datesOf("single-day-planner-ready")).toEqual([
    { first: "2030-06-04", last: "2030-06-04" },
  ]);
  expect(datesOf("single-day-planner-new")).toEqual([]);
  expect(datesOf("trip-planner-before")).toEqual([{ first: "2030-07-04", last: "2030-07-07" }]);
  expect(datesOf("trip-planner-during")).toEqual([{ first: "2030-06-03", last: "2030-06-06" }]);
});

test("everything they save is something the app accepts, on a day of their trip", () => {
  for (const { id } of visitors.flatMap(({ moments }) => moments).filter(({ saved }) => saved)) {
    const { trips, entries } = savedBy(id);
    for (const plan of trips) {
      expect(planSchema.parse(plan)).toEqual(plan);
      for (const { startsAt } of plan.bookings) {
        expect(parisDate(startsAt) >= (plan.dates?.first ?? "")).toBe(true);
        expect(parisDate(startsAt) <= (plan.dates?.last ?? "")).toBe(true);
      }
    }
    for (const entry of entries) {
      expect(dayEntrySchema.parse(entry)).toEqual(entry);
      expect(entry.placeId).not.toBeNull();
    }
  }
});

test("only what has already happened today is done", () => {
  const { entries } = savedBy("trip-planner-during");
  expect(entries.filter(({ at }) => at && at > NOW).map(({ status }) => status)).toEqual([
    "planned",
  ]);
  expect(entries.filter(({ at }) => at && at <= NOW).every(({ status }) => status === "done")).toBe(
    true,
  );
});
