import { expect, it } from "vitest";
import { ridePlaces } from "../data/ride-places.ts";
import type { DayItem } from "./day-plan.ts";
import { itemFacts } from "./item-facts.ts";
import type { DayEntry } from "./my-day.ts";
import { sampleTrip } from "./trip.ts";

const itemOf = (change: Partial<DayEntry>): DayItem => {
  const entry: DayEntry = {
    id: "1",
    day: "2030-07-05",
    at: null,
    kind: "ride",
    status: "planned",
    placeId: null,
    name: "Example",
    source: "manual",
    ...change,
  };
  return { id: entry.id, name: entry.name, at: null, kind: entry.kind, state: "planned", entry };
};
const tower = [...ridePlaces].find(([, { areaId }]) => areaId === "world-premiere")?.[0] ?? "";

it.each<[Partial<DayEntry>, string[]]>([
  [{ placeId: tower, source: "suggestion" }, ["Ride", "World Premiere", "Suggested"]],
  [{ kind: "meal", placeId: "Annette's Diner" }, ["Food", "Disney Village", "Added by you"]],
  [{ kind: "meal", placeId: "La Cantina" }, ["Food", "Hotel Santa Fe", "Added by you"]],
  [
    { kind: "show", placeId: "P1GS57", name: "Example Parade" },
    ["Parade", "Main Street, U.S.A.", "Added by you"],
  ],
  [{ kind: "other" }, ["Added by you"]],
  [{ kind: "ride", placeId: "unheard-of", source: null }, ["Ride"]],
])("says what something is, where it is and how it got there: %o", (change, facts) => {
  expect(itemFacts(itemOf(change))).toEqual(facts);
});

it("says when it was booked", () => {
  const [booking] = sampleTrip.plan.bookings;
  if (!booking) throw new Error("No booking");
  const { id, title: name, startsAt: at } = booking;
  const facts = itemFacts({ id, name, at, kind: "meal", state: "booked", booking });
  expect(facts.at(-1)).toBe("Booked");
});
