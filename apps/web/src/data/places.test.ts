import { expect, test } from "vitest";
import { restaurants } from "./places.ts";
import { restaurantsByHotel, restaurantsByLand, villageRestaurants } from "./restaurant-list.ts";

const listed = [
  ...Object.values(restaurantsByLand).flat(),
  ...villageRestaurants,
  ...Object.values(restaurantsByHotel).flat(),
];

test("every table-service and buffet restaurant takes bookings", () => {
  const sitDown = listed.filter(({ type }) => type === "table" || type === "buffet");
  expect(sitDown.filter(({ booking }) => !booking).map(({ name }) => name)).toEqual([]);
});

test("each bookable restaurant keeps the id that saved bookings hold", () => {
  const ids = restaurants.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.toSorted()).toMatchInlineSnapshot(`
    [
      "agrabah-cafe",
      "annettes-diner",
      "auberge-de-cendrillon",
      "beaver-creek-tavern",
      "billy-bobs",
      "bistrot-chez-remy",
      "brasserie-rosalie",
      "cape-cod",
      "captain-jacks",
      "casa-giulia",
      "chuck-wagon-cafe",
      "crocketts-tavern",
      "downtown-restaurant",
      "hunters-grill",
      "la-cantina",
      "la-foret-secrete",
      "la-grange",
      "lucky-nugget",
      "manhattan-restaurant",
      "plaza-gardens",
      "pym-kitchen",
      "regal-view",
      "royal-banquet",
      "royal-pub",
      "silver-spur",
      "sports-bar",
      "steakhouse",
      "table-de-lumiere",
      "victorias",
      "walts",
      "yacht-club",
    ]
  `);
});
