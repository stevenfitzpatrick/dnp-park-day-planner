import { expect, it } from "vitest";
import { sampleTrip } from "@/features/trips/utils/trip.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import type { DayEntry } from "../state/my-day.ts";
import type { DayItem } from "./day-plan.ts";
import { itemFacts } from "./item-facts.ts";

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
  [
    { placeId: tower, source: "suggestion" },
    ["Ride", "Adventure World", "World Premiere", "Suggested"],
  ],
  [{ kind: "meal", placeId: "Annette's Diner" }, ["Food", "Disney Village", "Added by you"]],
  [{ kind: "meal", placeId: "La Cantina" }, ["Food", "Hotel Santa Fe", "Added by you"]],
  [
    { kind: "show", placeId: "P1GS57", name: "Example Parade" },
    ["Parade", "Disneyland", "Main Street, U.S.A.", "Added by you"],
  ],
  [
    { kind: "meal", placeId: "6528b0e3-0e49-44f8-a2ca-b135a4d267a4" },
    ["Food", "Adventure World", "Added by you"],
  ],
  [{ kind: "show", placeId: "P2XX99", name: "New" }, ["Show", "Adventure World", "Added by you"]],
  [{ kind: "other" }, ["Added by you"]],
  [{ kind: "ride", placeId: "unheard-of", source: null }, ["Ride"]],
])("says what something is, where it is and how it got there: %o", (change, facts) => {
  expect(itemFacts(itemOf(change))).toEqual(facts);
});

const [booking] = sampleTrip.plan.bookings;
if (!booking) throw new Error("No booking");

it.each([
  [{ title: "Example", areaId: "fantasyland" }, ["Meal", "Disneyland", "Fantasyland", "Booked"]],
  [{ title: "The Royal Banquet", areaId: "resort" }, ["Meal", "Disneyland Hotel", "Booked"]],
  [{ title: "Annette's Diner", areaId: "resort" }, ["Meal", "Disney Village", "Booked"]],
  [{ title: "Somewhere else", areaId: "resort" }, ["Meal", "Booked"]],
])("says where a booking is: %o", (change, facts) => {
  const changed = { ...booking, kind: "meal" as const, placeId: "x", ...change };
  const { id, title: name, startsAt: at } = changed;
  const item = { id, name, at, kind: "meal" as const, state: "done" as const, booking: changed };
  expect(itemFacts(item)).toEqual(facts);
  expect(itemFacts({ ...item, state: "booked" })).toEqual(facts.slice(0, -1));
});
