import type { Menu, Price } from "@/features/dining/data/menus/menu.ts";
import type { Member } from "@/features/trips/utils/trip.ts";
import { euros } from "@/shared/utils/format.ts";

const CHILD_MENU_FROM = 3;
const ADULT_MENU_FROM = 12;

const times = ({ from, to }: Price, count: number): Price => ({
  from: from * count,
  to: to * count,
});

export function mealCost(
  { adult, child = adult }: Pick<NonNullable<Menu["cost"]>, "adult" | "child">,
  party: Member[],
) {
  const ages = party.map(({ kind, ageYears }) => (kind === "adult" ? ADULT_MENU_FROM : ageYears));
  const adults = ages.filter((age) => age !== null && age >= ADULT_MENU_FROM).length;
  const underThrees = ages.filter((age) => age !== null && age < CHILD_MENU_FROM).length;
  const unknownAges = ages.filter((age) => age === null).length;
  const children = party.length - adults - underThrees;
  const adultsCost = times(adult, adults);
  const childrenCost = times(child, children);
  return {
    adults: {
      count: adults,
      includesOlderChildren: adults > party.filter(({ kind }) => kind === "adult").length,
      cost: adultsCost,
    },
    children: { count: children, cost: childrenCost },
    underThrees,
    unknownAges,
    total: { from: adultsCost.from + childrenCost.from, to: adultsCost.to + childrenCost.to },
  };
}

export const formatPrice = ({ from, to }: Price) =>
  from === to ? euros(from) : `${euros(from)} to ${euros(to)}`;

const TWO_SIGNS_FROM = 20;
const THREE_SIGNS_FROM = 40;

export function priceSigns({ from, to }: Price) {
  const middle = (from + to) / 2;
  if (middle < TWO_SIGNS_FROM) return 1;
  return middle < THREE_SIGNS_FROM ? 2 : 3;
}
