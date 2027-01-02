import { expect, it } from "vitest";
import { newTrip } from "@/features/trips/utils/trip.ts";
import { rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import type { DayEntry } from "../state/my-day.ts";
import { daysLeft, hopesFor, hopesOn } from "./wish-list.ts";

const FRIDAY = "2030-01-04";
const SATURDAY = "2030-01-05";
const SUNDAY = "2030-01-06";
const TRIP_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

const plan = { ...newTrip.plan, dates: { first: FRIDAY, last: SUNDAY } };
const trip = {
  id: TRIP_ID,
  role: "owner" as const,
  trip: { ...newTrip, stage: "own" as const, plan },
};

const idOf = (name: string) => [...rideNames].find(([, other]) => other === name)?.[0] ?? name;
const wish = (name: string, day: string | null, tripId = TRIP_ID) => ({
  tripId,
  rideId: idOf(name),
  name,
  day,
});
const names = (hopes: ReturnType<typeof hopesFor>) => hopes.map((hope) => hope.wish.name);

it("moves a missed ride to today, and says which day it was for", () => {
  const [missed, later, any, outside] = hopesFor(
    [
      wish("Dumbo", FRIDAY),
      wish("Autopia", SUNDAY),
      wish("Orbitron", null),
      wish("Casey", "2030-02-01"),
    ],
    trip,
    SATURDAY,
  );
  expect(missed).toMatchObject({ day: SATURDAY, missedOn: FRIDAY });
  expect(later).toMatchObject({ day: SUNDAY, missedOn: null });
  expect(any).toMatchObject({ day: null, missedOn: null });
  expect(outside).toMatchObject({ day: null, missedOn: null });
});

it("keeps to its own trip, and ends with it", () => {
  const wishes = [wish("Dumbo", null), wish("Autopia", null, "another")];
  expect(names(hopesFor(wishes, trip, SATURDAY))).toEqual(["Dumbo"]);
  expect(hopesFor(wishes, trip, "2030-01-07")).toEqual([]);
});

it("offers a day its own rides and any-day rides in that day's park, but not a planned one", () => {
  const wishes = [
    wish("Autopia", SATURDAY),
    wish("Dumbo the Flying Elephant", SUNDAY),
    wish("Orbitron", null),
    wish("RC Racer", null),
    wish("Peter Pan's Flight", null),
  ];
  const hopes = hopesFor(wishes, trip, SATURDAY);
  const planned: DayEntry = {
    id: crypto.randomUUID(),
    day: SATURDAY,
    at: null,
    kind: "ride",
    status: "planned",
    placeId: idOf("Orbitron"),
    name: "Orbitron",
    source: "suggestion",
  };
  const inOnePark = { ...plan, parkByDay: { [SATURDAY]: "disneyland-park" } };
  expect(names(hopesOn(hopes, inOnePark, [planned], SATURDAY))).toEqual([
    "Autopia",
    "Peter Pan's Flight",
  ]);
});

it("counts the days still to come", () => {
  expect(daysLeft(plan, SATURDAY)).toEqual([SATURDAY, SUNDAY]);
  expect(daysLeft(plan, "2029-12-01")).toEqual([FRIDAY, SATURDAY, SUNDAY]);
});
