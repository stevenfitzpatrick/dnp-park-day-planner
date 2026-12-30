import {
  counterCost,
  counterDrinks,
  counterMenu,
  dishes,
  juice,
  kidsDrink,
  type Menu,
  menu,
  milkAndBeer,
  price,
  saladMenu,
  salads,
  setMenu,
} from "./menu.ts";

export const fantasyland: Record<string, Menu> = {
  "Auberge de Cendrillon": menu("P1NR01_auberge-de-cendrillon", {
    food: "French fine dining with princesses",
    menuDate: "October 2026",
    adultSets: [
      setMenu(
        "Three-course menu",
        100,
        {
          Starters: [
            "Pumpkin soup with mushrooms and seeds (vegan)",
            "Smoked salmon and spinach roll",
            "Duck pâté in pastry with apricot and ginger",
          ],
          Mains: [
            "Beef and potato bake with truffle sauce",
            "Prawn risotto with peas and parmesan",
            "Roast chicken with morel sauce and potatoes",
            "Soft chickpea patty (vegan)",
          ],
          Desserts: [
            "Dessert of the day",
            "Warm chocolate pudding with pistachio cream (vegan)",
            "Seasonal fruit in lemon jelly with red fruit",
          ],
        },
        { note: "Drinks are extra, or €125 with wine." },
      ),
    ],
    childSets: [
      setMenu("Children's menu, 3 to 11", 50, {
        Starters: [
          "Pumpkin soup with a cream cheese sandwich",
          "Smoked salmon rolled with cream cheese",
        ],
        Mains: ["Chicken with thyme", "Sole fillet", "Pasta with vegetables (vegetarian)"],
        Desserts: ["Surprise dessert", "Red fruit soup with vanilla cream"],
        Drink: ["Water, orange or apple juice, or milk"],
      }),
    ],
    drinks: dishes({
      "Soft drinks and juice": 6,
      "Still or sparkling water": [5, 6.5],
      "Bottle of wine": [38, 72],
    }),
    cost: {
      adult: price(100),
      child: price(50),
      note: "The three-course menu for adults and the children's menu. Adults' drinks are extra.",
    },
  }),
  "Au Chalet de la Marionnette": menu("P1NR02_au-chalet-de-la-marionnette", {
    food: "Burgers, hot dogs and roast chicken",
    menuDate: "November 2026",
    adultSets: [
      counterMenu("Breaded chicken burger menu", 22, ["Breaded chicken burger"], "Fries or salad"),
      counterMenu("Hot dog menu", 17.5, ["Hot dog"], "Fries or salad"),
      counterMenu("Vegan burger menu", 16.5, ["Plant-based burger (vegan)"], "Fries or salad"),
      saladMenu,
    ],
    childSets: [
      setMenu("Children's menu, 3 to 11", 10.5, {
        Mains: ["Small chicken burger", "Hot dog", "Four chicken nuggets"],
        Side: ["Fries or cherry tomatoes"],
        Treat: ["A small treat"],
        Drink: kidsDrink,
      }),
    ],
    mains: dishes({
      "Hot dog": 11.5,
      "Half roast chicken": 12,
      "Plant-based burger (vegan)": 12,
      ...salads,
      "Breaded chicken burger": 15,
    }),
    childDishes: dishes({ "Four chicken nuggets": 5.5 }),
    sides: dishes({ "Side salad": 3.3, Fries: 4.5, "Cheese pretzel": 5 }),
    desserts: dishes({
      "Yoghurt with fruit": 3,
      Cake: 3.8,
      "Bag of fruit": 4,
      "Chocolate dessert": 5,
      "Ice creams": [3.5, 4.5],
    }),
    drinks: dishes({
      ...counterDrinks,
      ...juice,
      ...milkAndBeer,
      "Slush drink, 25 or 50 cl": [3.5, 6],
    }),
    cost: counterCost(15, 22, 10.5),
  }),
  "Pizzeria Bella Notte": menu("P1NR06_pizzeria-bella-notte", {
    food: "Pizza and pasta",
    menuDate: "November 2026",
    adultSets: [
      counterMenu(
        "Spaghetti or pesto pasta menu",
        18,
        ["Spaghetti with chicken and turkey meatballs", "Pesto pasta"],
        "Garlic bread or side salad",
      ),
      counterMenu(
        "Pizza menu",
        17.5,
        ["Pepperoni pizza", "Four-cheese pizza"],
        "Garlic bread or side salad",
      ),
      counterMenu(
        "Rigatoni or lasagne menu",
        16.5,
        ["Rigatoni in tomato sauce (vegetarian)", "Beef lasagne"],
        "Garlic bread or side salad",
      ),
      saladMenu,
    ],
    childSets: [
      setMenu("Children's menu, 3 to 11", 10.5, {
        Mains: ["Small pizza", "Rigatoni in tomato sauce (vegetarian)", "Pesto pasta"],
        Side: ["Cherry tomatoes or side salad"],
        Treat: [
          "Apple purée, drinking yoghurt, filled doughnut balls, mini cheese or mini ice cream",
        ],
        Drink: kidsDrink,
      }),
    ],
    mains: dishes({
      "Rigatoni in tomato sauce (vegetarian)": 11,
      "Beef lasagne": 11,
      "Pepperoni pizza": 12,
      "Four-cheese pizza": 12,
      ...salads,
      "Spaghetti with chicken and turkey meatballs": 13,
      "Pesto pasta": 13,
    }),
    sides: dishes({
      "Side salad (vegetarian)": 3.3,
      "Cherry tomatoes (vegan)": 3.3,
      "Garlic bread": 4,
    }),
    desserts: dishes({
      "Yoghurt with fruit": 3,
      "Almond and chocolate cake": 3.8,
      "Bag of fruit": 4,
      Tiramisu: 5,
      "Ice creams": [3.5, 4.5],
      "Cake or mini ice cream with a drink": 7,
    }),
    drinks: dishes({ ...counterDrinks, ...juice, ...milkAndBeer }),
    cost: counterCost(15, 18, 10.5),
  }),
  "Toad Hall Restaurant": menu("P1NR07_toad-hall-restaurant", {
    food: "Fish and chips",
    menuDate: "November 2026",
    mains: dishes({
      "Fish and chips": 12,
      "Nine plant-based nuggets with chips (vegan)": 12,
      ...salads,
    }),
    childDishes: dishes({
      "Small fish and chips, 3 to 11": 8,
      "Apple purée, drinking yoghurt or mini cheese": 2.3,
    }),
    sides: dishes({ "Side salad": 3.3, Fries: 4.5, "Four squid fritters": 6 }),
    desserts: dishes({
      Yoghurt: 3,
      Brownie: 3.8,
      "Lemon meringue cupcake": 4,
      "Apple tart": 4,
      "Bag of fruit": 4,
      "Ice creams": [3.5, 4.5],
    }),
    drinks: dishes({ ...counterDrinks, ...juice, ...milkAndBeer, "Small bottle of wine": 8 }),
    cost: {
      adult: price(12),
      child: price(8),
      note: "One main each. Drinks, sides and desserts are extra, because there is no set menu here.",
    },
  }),
  "March Hare Refreshments": menu("P1NR04_march-hare-refreshments", {
    food: "Soft ice cream",
    menuDate: "November 2026",
    desserts: dishes({
      "Vanilla cone with sprinkles": 7,
      "Vanilla cone with caramel and popcorn": 7,
      "Vanilla ice cream with brownie and nuts": 7,
      "Any ice cream with a hot or cold drink": 10,
    }),
    drinks: dishes({ ...counterDrinks, ...juice }),
  }),
  "L'Arbre Enchanté": menu("P1NR00_l-arbre-enchante", {
    food: "Battered sausages on a stick",
    menuDate: "November 2026",
    adultSets: [
      setMenu("Corn dog menu", 12, {
        Includes: ["Beef sausage in corn batter", "Crisps", "A cold drink"],
      }),
    ],
    mains: dishes({ "Beef sausage in corn batter": 8.5 }),
    sides: dishes({ Crisps: 3.8 }),
    cost: { adult: price(12), note: "The corn dog menu each, with crisps and a drink." },
    note: "It does not show drinks prices.",
  }),
  "The Old Mill": menu("P1NR05_the-old-mill", {
    food: "Stuffed pizza bread and snacks",
    menuDate: "November 2026",
    mains: dishes({ "Pizza bread with ham and mozzarella": 7, "Four-cheese pizza bread": 7 }),
    sides: dishes({ "Cheese puffs": 3.3 }),
    desserts: dishes({ "Apple purée": 2.3 }),
    drinks: dishes(counterDrinks),
    cost: { adult: price(7), note: "One pizza bread each. Drinks and snacks are extra." },
  }),
};
