import { describe, expect, it } from "vitest";
import { allMenus, menuFor, menuNames } from "@/features/dining/data/menus/index.ts";
import type { Member } from "@/features/trips/utils/trip.ts";
import { hotelRestaurants } from "@/services/themeparks/catalog/hotel-restaurants.ts";
import { parkRestaurantNames } from "@/services/themeparks/catalog/restaurant-facts.ts";
import { villageRestaurants } from "@/services/themeparks/catalog/restaurant-list.ts";
import { formatPrice, mealCost, priceSigns } from "./meal-cost.ts";

const HYPERION = "2683a803-03c4-48b6-9bbd-a7298400a675";
const person = (kind: Member["kind"], ageYears: number | null = null): Member => ({
  id: `${kind}-${ageYears}`,
  kind,
  label: kind,
  heightCm: null,
  ageYears,
});
const costFor = (...party: Member[]) => {
  const menu = menuFor(HYPERION, "Café Hyperion");
  if (!menu?.cost) throw new Error("No menu for Café Hyperion");
  return mealCost(menu.cost, party);
};

describe("mealCost", () => {
  it("adds up adults and children aged 3 to 11", () => {
    const cost = costFor(person("adult"), person("adult"), person("child", 3), person("child", 11));
    expect(cost.adults).toEqual({
      count: 2,
      includesOlderChildren: false,
      cost: { from: 30, to: 35 },
    });
    expect(cost.children).toEqual({ count: 2, cost: { from: 21, to: 21 } });
    expect(cost.total).toEqual({ from: 51, to: 56 });
  });

  it("counts children of 12 or over at the adult price", () => {
    const { adults, children } = costFor(person("adult"), person("child", 12));
    expect(adults).toMatchObject({ count: 2, includesOlderChildren: true });
    expect(children.count).toBe(0);
  });

  it("leaves out under-3s and says how many", () => {
    const cost = costFor(person("adult"), person("child", 2), person("child", 0));
    expect(cost.underThrees).toBe(2);
    expect(cost.total).toEqual({ from: 15, to: 17.5 });
  });

  it("counts a child with no age at the children's price and says so", () => {
    const cost = costFor(person("adult"), person("child"));
    expect(cost.unknownAges).toBe(1);
    expect(cost.children.count).toBe(1);
  });
});

it("shows cents only when there are some", () => {
  expect(formatPrice({ from: 12, to: 12 })).toBe("€12");
  expect(formatPrice({ from: 15, to: 17.5 })).toBe("€15 to €17.50");
});

it("counts everyone at one price where there is no children's menu", () => {
  const cost = mealCost({ adult: { from: 9, to: 10 } }, [person("adult"), person("child", 5)]);
  expect(cost.total).toEqual({ from: 18, to: 20 });
});

describe("the menus", () => {
  const listed = [
    ...parkRestaurantNames,
    ...[...villageRestaurants, ...hotelRestaurants].map(({ name }) => name),
  ];

  it("use the names in the restaurant list", () => {
    expect(menuNames.filter((name) => !listed.includes(name))).toEqual([]);
  });

  it("are missing only where no official menu was found", () => {
    expect(listed.filter((name) => !menuNames.includes(name))).toEqual([
      "FAN-tastic Food Truck",
      "WEB Food Truck",
      "Annette's Diner",
      "McDonald's",
      "La Forêt Secrète",
      "Starbucks at Hotel Cheyenne",
      "Starbucks at Hotel Santa Fe",
    ]);
  });

  it("never list a price range backwards", () => {
    const prices = allMenus.flatMap((menu) => [
      ...[...menu.adultSets, ...menu.childSets].map(({ price }) => price),
      ...[menu.mains, menu.childDishes, menu.sides, menu.desserts, menu.drinks]
        .flat()
        .flatMap(({ price }) => price ?? []),
      ...(menu.cost ? [menu.cost.adult, menu.cost.child ?? menu.cost.adult] : []),
    ]);
    expect(prices.filter(({ from, to }) => from <= 0 || to < from)).toEqual([]);
  });
});

describe("priceSigns", () => {
  it.each([
    [7, 7, 1],
    [19, 20.5, 1],
    [20, 20, 2],
    [39.5, 39.5, 2],
    [40, 40, 3],
    [100, 120, 3],
  ])("gives €%s to €%s %s signs", (from, to, signs) => {
    expect(priceSigns({ from, to })).toBe(signs);
  });
});
