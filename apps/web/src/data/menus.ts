import { restaurantNameFor } from "./restaurant-facts.ts";

export type Price = { from: number; to: number };
export type SetPrice = { price: Price; about: boolean; includes: string };
export type Menu = {
  food: string;
  adult: SetPrice & { isSetMenu: boolean };
  child: SetPrice;
  extras: string;
  sections: { title: string; note?: string; items: { name: string; price?: Price }[] }[];
  leftOut?: string;
  menuDate: string;
  checkedOn: string;
  officialMenu: string;
};

const officialMenu = (file: string) =>
  `https://media.disneylandparis.com/d4th/en-gb/images/${file}.pdf`;
const at = (from: number, to = from): Price => ({ from, to });
const item = (name: string, from?: number, to?: number) =>
  from === undefined ? { name } : { name, price: at(from, to) };

const counterDrinks = {
  title: "Drinks",
  items: [
    item("Water, soft drinks and juice", 3.5, 4.2),
    item("Coffee, tea and hot chocolate", 3.3, 4.2),
    item("Small draught beer, 25 cl", 5),
  ],
};
const CHECKED_ON = "30 December 2026";

const menus: Record<string, Menu> = {
  "Walt’s": {
    food: "American classics",
    adult: {
      price: at(55),
      about: false,
      isSetMenu: true,
      includes: "Starter, main and dessert",
    },
    child: { price: at(30), about: false, includes: "Starter, main, dessert and a drink" },
    extras: "Adults' drinks are extra.",
    sections: [
      {
        title: "Starters",
        note: "Included in the set menu",
        items: [
          item("Seasonal vegetable soup"),
          item("Chicken pot pie"),
          item("Salad with apple, pecans and blue cheese"),
          item("Red cabbage served two ways, with tofu"),
        ],
      },
      {
        title: "Mains",
        note: "Included in the set menu",
        items: [
          item("Barbecue-glazed chicken with polenta"),
          item("Chilli con carne with rice"),
          item("Mac and cheese with pastrami"),
          item("Sea bass with black rice"),
          item("Stuffed cabbage with plant protein"),
        ],
      },
      {
        title: "Desserts",
        note: "Included in the set menu",
        items: [
          item("Lemon meringue tart"),
          item("Pineapple upside-down cake"),
          item("Ice cream sundae"),
          item("Chocolate and sweet potato brookie"),
          item("Mascarpone and praline mille-feuille"),
        ],
      },
      {
        title: "Drinks",
        items: [
          item("Water, soft drinks and juice", 5, 6.5),
          item("Three small glasses of wine", 20),
        ],
      },
    ],
    menuDate: "October 2025",
    checkedOn: CHECKED_ON,
    officialMenu: officialMenu("P1MR10_walts-american-restaurant"),
  },
  "The Lucky Nugget Saloon": {
    food: "Burgers and ribs",
    adult: {
      price: at(28, 32),
      about: false,
      isSetMenu: true,
      includes: "Main, fries or salad, and a drink. The double burger is the dearest",
    },
    child: { price: at(16), about: false, includes: "Main, side, dessert and a drink" },
    extras: "Adults' desserts are extra.",
    sections: [
      {
        title: "Mains on their own",
        items: [
          item("Beef burger", 20),
          item("Double beef burger with bacon", 25),
          item("Crispy chicken with sweet chilli sauce", 20),
          item("Pork ribs with onion rings", 20),
          item("Bean and vegetable stew, vegetarian", 20),
        ],
      },
      {
        title: "Desserts",
        items: [
          item("Fruit salad with blood orange", 5),
          item("Doughnut", 6),
          item("Chocolate and pecan brownie", 6),
          item("Muffin", 6.5),
          item("Vanilla sundae", 8),
        ],
      },
      {
        title: "Drinks",
        items: [
          item("Water, soft drinks and juice", 3.8, 5),
          item("Coffee, tea and hot chocolate", 3.5, 4.4),
          item("Small draught beer, 25 cl", 5.5),
          item("Glass of wine", 6.5, 7),
        ],
      },
    ],
    leftOut: "Christmas specials are left out.",
    menuDate: "November 2026",
    checkedOn: CHECKED_ON,
    officialMenu: officialMenu("P1RR03_lucky-nugget-saloon"),
  },
  "Colonel Hathi’s Outpost Restaurant": {
    food: "Pizza and mild Indian dishes",
    adult: { price: at(12, 15), about: false, isSetMenu: false, includes: "One main" },
    child: {
      price: at(10.5),
      about: false,
      includes: "Pasta or a small pizza, side, dessert and a drink",
    },
    extras: "Adults' sides, drinks and desserts are extra.",
    sections: [
      {
        title: "Mains",
        items: [
          item("Four-cheese pizza", 12),
          item("Pepperoni pizza", 12),
          item("Tandoori chicken with rice", 15),
          item("Lentil dahl with rice and naan", 15),
          item("Small children's pizza", 6),
          item("Pasta with tomato sauce", 6),
        ],
      },
      {
        title: "Sides",
        items: [
          item("Eight vegetable pakoras", 6.5),
          item("Six onion bhajis", 6.5),
          item("Naan", 3.3),
          item("Side salad or cherry tomatoes", 3.3),
        ],
      },
      {
        title: "Desserts",
        items: [
          item("Yoghurt with fruit", 3),
          item("Almond and chocolate cake", 3.8),
          item("Bag of fruit", 4),
          item("Ice creams and lollies", 3.5, 4.5),
        ],
      },
      counterDrinks,
    ],
    leftOut: "Christmas specials are left out.",
    menuDate: "November 2026",
    checkedOn: CHECKED_ON,
    officialMenu: officialMenu("P1AR03_colonel-hathis-pizza-outpost"),
  },
  "Toad Hall Restaurant": {
    food: "British favourites",
    adult: { price: at(12), about: false, isSetMenu: false, includes: "One main" },
    child: { price: at(8), about: true, includes: "Small fish and chips" },
    extras: "Drinks and desserts are extra.",
    sections: [
      {
        title: "Mains",
        items: [
          item("Fish and chips", 12),
          item("Nine plant-based nuggets and chips", 12),
          item("Chicken salad", 12),
          item("Vegan salad", 12),
        ],
      },
      {
        title: "Sides",
        items: [item("Four squid fritters", 6), item("Chips", 4.5), item("Side salad", 3.3)],
      },
      {
        title: "Desserts",
        items: [
          item("Yoghurt with fruit", 3),
          item("Chocolate and pecan brownie", 3.8),
          item("Apple and cinnamon tart", 4),
          item("Lemon meringue cupcake", 4),
          item("Bag of fruit", 4),
          item("Ice creams and lollies", 3.5, 4.5),
        ],
      },
      counterDrinks,
    ],
    leftOut: "Christmas specials are left out.",
    menuDate: "November 2026",
    checkedOn: CHECKED_ON,
    officialMenu: officialMenu("P1NR07_toad-hall-restaurant"),
  },
  "Café Hyperion": {
    food: "Burgers and salads",
    adult: {
      price: at(15, 17.5),
      about: false,
      isSetMenu: true,
      includes: "Burger with fries or salad, or a large salad, and a drink",
    },
    child: {
      price: at(10.5),
      about: false,
      includes: "Small burger or nuggets, sides and a drink",
    },
    extras: "Adults' desserts are extra.",
    sections: [
      {
        title: "Mains on their own",
        items: [
          item("Cheeseburger", 12),
          item("Chicken burger", 11),
          item("Fish burger", 11),
          item("Plant-based burger", 12),
          item("Chicken salad", 12),
          item("Vegan salad", 12),
          item("Small cheeseburger or chicken burger", 7),
          item("Four, six or nine chicken nuggets", 5.5, 10.5),
        ],
      },
      { title: "Sides", items: [item("Fries", 4.5), item("Side salad", 3.3)] },
      {
        title: "Desserts",
        items: [
          item("Yoghurt with fruit", 3),
          item("Chocolate and pecan brownie", 3.8),
          item("Bag of fruit", 4),
          item("Cookie", 4.3),
          item("Ice creams and lollies", 3.5, 4.5),
        ],
      },
      counterDrinks,
    ],
    leftOut: "Christmas specials are left out.",
    menuDate: "November 2026",
    checkedOn: CHECKED_ON,
    officialMenu: officialMenu("P1DR01_cafe-hyperion"),
  },
};

export const menuNames = Object.keys(menus);
export const menuFor = (restaurantId: string) => menus[restaurantNameFor(restaurantId) ?? ""];
