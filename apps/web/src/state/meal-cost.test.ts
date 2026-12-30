import { describe, expect, it } from "vitest";
import { menuFor, menuNames } from "../data/menus.ts";
import { parkRestaurantNames } from "../data/restaurant-facts.ts";
import { formatPrice, mealCost } from "./meal-cost.ts";
import type { Member } from "./trip.ts";

const HYPERION = "2683a803-03c4-48b6-9bbd-a7298400a675";
const person = (kind: Member["kind"], ageYears: number | null = null): Member => ({
  id: `${kind}-${ageYears}`,
  kind,
  label: kind,
  heightCm: null,
  ageYears,
});
const costFor = (...party: Member[]) => {
  const menu = menuFor(HYPERION);
  if (!menu) throw new Error("No menu for Café Hyperion");
  return mealCost(menu, party);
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

it("names every restaurant with a menu as the restaurant list does", () => {
  expect(menuNames.filter((name) => !parkRestaurantNames.includes(name))).toEqual([]);
});
