import { expect, test } from "vitest";
import { hotelRestaurants } from "./hotel-restaurants.ts";
import { restaurants } from "./places.ts";
import { parkRestaurants, villageRestaurants } from "./restaurant-facts.ts";

const plainName = (name: string) => name.replace(/’/g, "'").replace(/^The | Restaurant$/g, "");

test("every table-service and buffet restaurant can be picked for a table booking", () => {
  const listed = restaurants.map(({ name }) => plainName(name));
  const takeBookings = [...parkRestaurants, ...villageRestaurants, ...hotelRestaurants].filter(
    ({ type }) => type === "table" || type === "buffet",
  );
  expect(takeBookings.length).toBeGreaterThan(20);
  expect(
    takeBookings.map(({ name }) => plainName(name)).filter((n) => !listed.includes(n)),
  ).toEqual([]);
});
