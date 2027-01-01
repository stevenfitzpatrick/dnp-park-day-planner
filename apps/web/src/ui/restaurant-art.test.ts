import { expect, test } from "vitest";
import { hotelRestaurants } from "../data/hotel-restaurants.ts";
import { parkRestaurantNames } from "../data/restaurant-facts.ts";
import { villageRestaurants } from "../data/restaurant-list.ts";
import { restaurantBadge } from "./restaurant-art.tsx";

test("every restaurant has its own badge, apart from the ice cream stand we have no photo of", () => {
  const names = [
    ...parkRestaurantNames,
    ...[...villageRestaurants, ...hotelRestaurants].map(({ name }) => name),
  ];
  expect(names.filter((name) => !restaurantBadge(name))).toEqual(["Speciality Ice Cream"]);
  const badges = names.flatMap((name) => restaurantBadge(name) ?? []);
  expect(new Set(badges).size).toBe(badges.length);
});
