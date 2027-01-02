export type Price = { from: number; to: number };
export type Dish = { name: string; price?: Price };
export type SetMenu = {
  name: string;
  price: Price;
  note?: string;
  courses: { title: string; dishes: string[] }[];
};
export type Menu = {
  food: string;
  adultSets: SetMenu[];
  childSets: SetMenu[];
  mains: Dish[];
  childDishes: Dish[];
  sides: Dish[];
  desserts: Dish[];
  drinks: Dish[];
  cost: { adult: Price; child?: Price; note: string } | null;
  note?: string;
  menuDate: string;
  officialMenu: string;
};

type Amount = number | [from: number, to: number];
export const price = (amount: Amount): Price =>
  typeof amount === "number" ? { from: amount, to: amount } : { from: amount[0], to: amount[1] };

export const dishes = (list: Record<string, Amount | null>): Dish[] =>
  Object.entries(list).map(([name, amount]) =>
    amount === null ? { name } : { name, price: price(amount) },
  );

export const setMenu = (
  name: string,
  amount: Amount,
  courses: Record<string, string[]>,
  more: Pick<SetMenu, "note"> = {},
): SetMenu => ({
  name,
  price: price(amount),
  courses: Object.entries(courses).map(([title, choices]) => ({ title, dishes: choices })),
  ...more,
});

type MenuDetails = Pick<Menu, "food" | "menuDate"> &
  Partial<Omit<Menu, "food" | "menuDate" | "officialMenu">>;

export const menu = (file: string, details: MenuDetails): Menu => ({
  adultSets: [],
  childSets: [],
  mains: [],
  childDishes: [],
  sides: [],
  desserts: [],
  drinks: [],
  cost: null,
  officialMenu: `https://media.disneylandparis.com/d4th/en-gb/images/${file}.pdf`,
  ...details,
});

export const counterDrinks = {
  "Soft drinks, 50 cl": 4.2,
  "Still or sparkling water, 50 cl": [3.5, 3.8],
  "Coffee, tea and hot chocolate": [3.3, 4.2],
} satisfies Record<string, Amount>;

export const juice = { "Orange or apple juice": 3.8 };

export const oneMainEach = "One main each. Drinks, sides and desserts are extra.";
export const oldCopy =
  "This is the newest official copy we found and it is old, so expect prices to have gone up.";

export const counterMenu = (name: string, amount: Amount, mains: string[], side?: string) =>
  setMenu(name, amount, {
    Main: mains,
    ...(side && { Side: [side] }),
    Drink: ["A cold drink, 50 cl"],
  });

export const salads = {
  "Chicken, egg and cheese salad": 12,
  "Grain, lentil and chickpea salad (vegan)": 12,
};
export const saladMenu = counterMenu("Salad menu", 15, [
  "Chicken, egg and cheese salad",
  "Grain, lentil and chickpea salad (vegan)",
]);

export const kidsDrink = ["Apple and strawberry drink, milk or water"];
export const milkAndBeer = { "Milk, 20 cl": 2.5, "Draught beer, 25 cl": 5 };
export const counterCost = (from: number, to: number, child: number): Menu["cost"] => ({
  adult: price([from, to]),
  child: price(child),
  note: "One set menu each, with a drink.",
});

export const buffet = (
  adult: number,
  child: number,
  note?: string,
  drink = "A cold drink or water",
) => {
  const extra = note ? { note } : {};
  return {
    food: "All-you-can-eat buffet",
    adultSets: [setMenu("Adult buffet", adult, { Includes: ["All you can eat", drink] }, extra)],
    childSets: [
      setMenu(
        "Children's buffet, 3 to 11",
        child,
        { Includes: ["All you can eat", "Water, orange or apple juice, or milk"] },
        extra,
      ),
    ],
    cost: { adult: price(adult), child: price(child), note: "The buffet with one drink each." },
    note: "The menu does not list the buffet dishes.",
  };
};
