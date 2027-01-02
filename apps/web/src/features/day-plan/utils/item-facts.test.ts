import { PARKS } from "@planner/planning-engine";
import { expect, it } from "vitest";
import { sampleTrip } from "@/features/trips/utils/trip.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import type { DayEntry } from "../state/my-day.ts";
import type { DayItem } from "./day-plan.ts";
import { type ItemFacts, itemFacts } from "./item-facts.ts";

const { id: disneyland } = PARKS.disneyland;
const { id: adventure } = PARKS.adventureWorld;
const facts = (
  type: ItemFacts["type"],
  parkId: string | null,
  place: string | null,
  source: ItemFacts["source"],
): ItemFacts => ({ type, parkId, place, source });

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

it.each<[Partial<DayEntry>, ItemFacts]>([
  [
    { placeId: tower, source: "suggestion" },
    facts("Ride", adventure, "World Premiere", "Suggested"),
  ],
  [
    { kind: "meal", placeId: "Annette's Diner" },
    facts("Food", null, "Disney Village", "Added by you"),
  ],
  [{ kind: "meal", placeId: "La Cantina" }, facts("Food", null, "Hotel Santa Fe", "Added by you")],
  [
    { kind: "show", placeId: "P1GS57", name: "Example Parade" },
    facts("Parade", disneyland, "Main Street, U.S.A.", "Added by you"),
  ],
  [
    { kind: "meal", placeId: "6528b0e3-0e49-44f8-a2ca-b135a4d267a4" },
    facts("Food", adventure, null, "Added by you"),
  ],
  [
    { kind: "show", placeId: "P2XX99", name: "New" },
    facts("Show", adventure, null, "Added by you"),
  ],
  [{ kind: "other" }, facts(null, null, null, "Added by you")],
  [{ kind: "ride", placeId: "unheard-of", source: null }, facts("Ride", null, null, null)],
])("says what something is, where it is and how it got there: %o", (change, expected) => {
  expect(itemFacts(itemOf(change))).toEqual(expected);
});

const [booking] = sampleTrip.plan.bookings;
if (!booking) throw new Error("No booking");

it.each([
  [{ title: "Example", areaId: "fantasyland" }, disneyland, "Fantasyland"],
  [{ title: "The Royal Banquet", areaId: "resort" }, null, "Disneyland Hotel"],
  [{ title: "Annette's Diner", areaId: "resort" }, null, "Disney Village"],
  [{ title: "Somewhere else", areaId: "resort" }, null, null],
])("says where a booking is: %o", (change, parkId, place) => {
  const changed = { ...booking, kind: "meal" as const, placeId: "x", ...change };
  const { id, title: name, startsAt: at } = changed;
  const item = { id, name, at, kind: "meal" as const, state: "done" as const, booking: changed };
  expect(itemFacts(item)).toEqual(facts("Meal", parkId, place, "Booked"));
  expect(itemFacts({ ...item, state: "booked" })).toEqual(facts("Meal", parkId, place, null));
});
