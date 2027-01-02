import { PARKS } from "@planner/planning-engine";
export type RestaurantType = "table" | "buffet" | "quick" | "lounge" | "snacks" | "other";

export type ListedRestaurant = {
  name: string;
  type: RestaurantType;
  feedId?: string;
  booking?: { id: string; areaId: string; hasCharacters?: true };
  closedBefore?: string;
};

export const DISNEY_VILLAGE = "Disney Village";

export const restaurantsByLand: Record<string, ListedRestaurant[]> = {
  "Main Street, U.S.A.": [
    {
      name: "Walt's",
      type: "table",
      feedId: "ca17a056-3f23-41d2-babb-af6b178a9456",
      booking: { id: "walts", areaId: "main-street" },
    },
    {
      name: "Plaza Gardens Restaurant",
      type: "buffet",
      feedId: "5b492a0f-7c9f-4c82-b6dc-4d1be20f7b1e",
      booking: { id: "plaza-gardens", areaId: "main-street", hasCharacters: true },
    },
    { name: "Casey's Corner", type: "quick", feedId: "d5c26c67-691b-4250-985f-fdda5e5ac233" },
    { name: "Market House Deli", type: "quick", feedId: "5b3c8ce8-e773-4f4c-a508-cadde75188ce" },
    { name: "Cable Car Bake Shop", type: "snacks", feedId: "98e395e6-4a32-4995-98f2-ff766d86c368" },
    { name: "Cookie Kitchen", type: "snacks", feedId: "b1d843de-80b6-4ee1-bfd4-54d40f6026e7" },
    {
      name: "The Gibson Girl Ice Cream Parlour",
      type: "snacks",
      feedId: "5ae7196f-3096-478b-b602-b8fe49d964ea",
    },
    {
      name: "The Ice Cream Company",
      type: "snacks",
      feedId: "678d76cf-6b24-40ec-a536-26c3667745e8",
    },
    {
      name: "Victoria's Home-Style Restaurant",
      type: "snacks",
      feedId: "f47b8d8b-a5a7-4f8c-a1ef-759621a5ee81",
      booking: { id: "victorias", areaId: "main-street" },
    },
  ],
  Frontierland: [
    {
      name: "Silver Spur Steakhouse",
      type: "table",
      feedId: "222aa656-ac33-457c-8193-7c625949f40e",
      booking: { id: "silver-spur", areaId: "frontierland" },
    },
    {
      name: "The Lucky Nugget Saloon",
      type: "table",
      feedId: "04123960-2968-4bea-ac47-c9aeba4ed581",
      booking: { id: "lucky-nugget", areaId: "frontierland" },
    },
    { name: "Casa de Coco", type: "quick", feedId: "e133de74-a086-4991-9ad9-6b72368447bd" },
    {
      name: "Cowboy Cookout Barbecue",
      type: "quick",
      feedId: "4b2f71bd-332b-478c-8cd0-8627b3ec13fc",
    },
    { name: "Critter Corral", type: "quick", feedId: "2060c5ac-2ca2-48d0-9772-8f1b5fd3a702" },
    { name: "Last Chance Cafe", type: "quick", feedId: "ac95f062-776b-48d9-bc77-869a9307dac7" },
    { name: "Overland Trail Cafe", type: "snacks", feedId: "ee25803b-51b1-4c67-86c3-eb4121c2ca8c" },
  ],
  Adventureland: [
    {
      name: "Captain Jack's",
      type: "table",
      feedId: "8598d1c9-9693-4b10-a7a8-50077ba62a3f",
      booking: { id: "captain-jacks", areaId: "adventureland" },
    },
    {
      name: "Agrabah Café Restaurant",
      type: "buffet",
      feedId: "3a91b818-cb5f-4900-b93e-c67e25f5956d",
      booking: { id: "agrabah-cafe", areaId: "adventureland" },
    },
    {
      name: "Colonel Hathi's Outpost Restaurant",
      type: "quick",
      feedId: "c8e304bd-876d-46e2-a412-7f8bc1e73a09",
    },
    {
      name: "Restaurant Hakuna Matata",
      type: "quick",
      feedId: "98e16089-4a95-4565-830a-faf5f730272d",
    },
    { name: "Café de la Brousse", type: "snacks", feedId: "dd0f02c0-3714-47e2-b761-086cd752b207" },
    { name: "Cool Post", type: "snacks", feedId: "3954d4fe-3420-4df8-926c-aa2b0cc89853" },
  ],
  Fantasyland: [
    {
      name: "Auberge de Cendrillon",
      type: "table",
      feedId: "616bc6d6-5a14-4d39-90c3-88f6d61e5fd6",
      booking: { id: "auberge-de-cendrillon", areaId: "fantasyland", hasCharacters: true },
    },
    {
      name: "Au Chalet de la Marionnette",
      type: "quick",
      feedId: "e9124220-9699-4014-8e65-06cad9814a5b",
    },
    { name: "Pizzeria Bella Notte", type: "quick", feedId: "4a0db383-6bb7-49e2-bc1e-06997e65325f" },
    { name: "Toad Hall Restaurant", type: "quick", feedId: "d0f981f2-9813-45a4-a623-a34380247b62" },
    { name: "L'Arbre Enchanté", type: "snacks", feedId: "5bd7aa6a-69f5-443a-8c8a-e007678336d8" },
    {
      name: "March Hare Refreshments",
      type: "snacks",
      feedId: "c7773e1f-c75d-4ab8-b6e6-a797abfa82d9",
    },
    { name: "The Old Mill", type: "snacks", feedId: "4459f001-9dfe-4ddc-844a-6ae0e7bc36d5" },
  ],
  Discoveryland: [
    { name: "Café Hyperion", type: "quick", feedId: "2683a803-03c4-48b6-9bbd-a7298400a675" },
    { name: "Cool Station", type: "snacks", feedId: "ef54a7f3-8276-4879-a431-0b9f9219ac78" },
    { name: "Rocket Café", type: "snacks", feedId: "69ab4a1d-725e-4bdc-8284-7c076001b523" },
  ],
  [PARKS.adventureWorld.name]: [
    {
      name: "Bistrot Chez Rémy",
      type: "table",
      feedId: "6528b0e3-0e49-44f8-a2ca-b135a4d267a4",
      booking: { id: "bistrot-chez-remy", areaId: "worlds-of-pixar" },
    },
    {
      name: "The Regal View Restaurant",
      type: "table",
      feedId: "ff75413f-edee-4f9c-a9e8-0da580d127e2",
      booking: { id: "regal-view", areaId: "adventure-way", hasCharacters: true },
    },
    {
      name: "PYM Kitchen",
      type: "buffet",
      feedId: "5f492609-5f79-4ca2-a3ca-39cdd0438739",
      booking: { id: "pym-kitchen", areaId: "avengers-campus" },
    },
    { name: "Café Luminosity", type: "quick", feedId: "b346283b-5b8a-4d9f-b0ae-445ad2a13853" },
    {
      name: "La Terrasse Panoramique",
      type: "quick",
      feedId: "fc6dcafb-0ca7-42eb-9da8-ca6efd3c3806",
    },
    { name: "Nordic Crowns Tavern", type: "quick", feedId: "9ee859db-2623-4ba3-8b40-ef32972cb8ee" },
    { name: "Stark Factory", type: "quick", feedId: "7dae6b67-0da8-4cb6-8e6e-fb2c2f262a4d" },
    { name: "Super Diner", type: "quick", feedId: "80283731-cd16-42fe-860e-28c70de9e59c" },
    {
      name: "The Hollywood Gardens Restaurant",
      type: "quick",
      feedId: "d75b7092-0bf9-4a94-bef9-2c9979b8a889",
    },
    {
      name: "The Regal View Lounge",
      type: "lounge",
      feedId: "37588b4a-f847-4fb1-a6c0-6fabd2aa5cba",
    },
    { name: "Chez Berlioz", type: "snacks", feedId: "54b320f7-6063-4738-a92f-166ac1c5c3a4" },
    { name: "Chez Marie", type: "snacks", feedId: "47afeb9c-2c88-4c71-bbeb-4aeb19361c04" },
    { name: "Chez Toulouse", type: "snacks", feedId: "2325d6b6-e32a-4fb9-b805-5963b1cbcd64" },
    {
      name: "FAN-tastic Food Truck",
      type: "snacks",
      feedId: "679f0091-d7f9-4b09-85bf-75827abb6219",
    },
    { name: "Ice Cream Creations", type: "snacks", feedId: "2d2e9053-4eba-4d44-a343-f88570c0513f" },
    { name: "Laugh'N' Go!", type: "snacks", feedId: "1c04ec07-13c2-4d83-af15-6d9bac387db1" },
    { name: "Searchlight", type: "snacks", feedId: "20e0430d-a0d4-4bbf-a5da-b6cff3ffd23a" },
    {
      name: "Speciality Ice Cream",
      type: "snacks",
      feedId: "290f42d3-46bd-4cd1-b69d-891788b0afdb",
    },
    { name: "WEB Food Truck", type: "snacks", feedId: "460759ef-bceb-4e07-bdaa-7d1ab81e1413" },
  ],
};

export const villageRestaurants: ListedRestaurant[] = [
  {
    name: "Annette's Diner",
    type: "table",
    closedBefore: "2027-03-01",
    booking: { id: "annettes-diner", areaId: "resort" },
  },
  {
    name: "Brasserie Rosalie",
    type: "table",
    booking: { id: "brasserie-rosalie", areaId: "resort" },
  },
  { name: "Casa Giulia", type: "table", booking: { id: "casa-giulia", areaId: "resort" } },
  { name: "Sports Bar & Lounge", type: "table", booking: { id: "sports-bar", areaId: "resort" } },
  { name: "The Royal Pub", type: "table", booking: { id: "royal-pub", areaId: "resort" } },
  { name: "The Steakhouse", type: "table", booking: { id: "steakhouse", areaId: "resort" } },
  { name: "Billy Bob's Buffet", type: "buffet", booking: { id: "billy-bobs", areaId: "resort" } },
  {
    name: "La Grange at Billy Bob's",
    type: "buffet",
    booking: { id: "la-grange", areaId: "resort" },
  },
  { name: "Earl of Sandwich", type: "quick" },
  { name: "Five Guys", type: "quick" },
  { name: "Giulia Express", type: "quick" },
  { name: "Le Comptoir", type: "quick" },
  { name: "McDonald's", type: "quick" },
  { name: "Vapiano", type: "quick" },
  { name: "Billy Bob's Country Western Saloon", type: "lounge" },
  { name: "Starbucks Coffee", type: "snacks" },
];

export const restaurantsByHotel: Record<string, ListedRestaurant[]> = {
  "disneyland-hotel": [
    {
      name: "La Forêt Secrète",
      type: "table",
      booking: { id: "la-foret-secrete", areaId: "resort" },
    },
    {
      name: "La Table de Lumière",
      type: "table",
      booking: { id: "table-de-lumiere", areaId: "resort", hasCharacters: true },
    },
    {
      name: "Royal Banquet",
      type: "buffet",
      booking: { id: "royal-banquet", areaId: "resort", hasCharacters: true },
    },
    { name: "Fleur de Lys Bar", type: "lounge" },
  ],
  "new-york": [
    {
      name: "Manhattan Restaurant",
      type: "table",
      booking: { id: "manhattan-restaurant", areaId: "resort" },
    },
    {
      name: "Downtown Restaurant",
      type: "buffet",
      booking: { id: "downtown-restaurant", areaId: "resort" },
    },
    { name: "Bleecker Street Lounge", type: "lounge" },
    { name: "Skyline Bar", type: "lounge" },
  ],
  "newport-bay": [
    { name: "Yacht Club", type: "table", booking: { id: "yacht-club", areaId: "resort" } },
    { name: "Cape Cod", type: "buffet", booking: { id: "cape-cod", areaId: "resort" } },
    { name: "Captain's Quarters", type: "lounge" },
  ],
  "sequoia-lodge": [
    {
      name: "Beaver Creek Tavern",
      type: "buffet",
      booking: { id: "beaver-creek-tavern", areaId: "resort" },
    },
    { name: "Hunter's Grill", type: "buffet", booking: { id: "hunters-grill", areaId: "resort" } },
    { name: "Redwood Bar and Lounge", type: "lounge" },
  ],
  cheyenne: [
    {
      name: "Chuck Wagon Café",
      type: "buffet",
      booking: { id: "chuck-wagon-cafe", areaId: "resort" },
    },
    { name: "Red Garter Saloon", type: "lounge" },
    { name: "Starbucks at Hotel Cheyenne", type: "snacks" },
  ],
  "santa-fe": [
    { name: "La Cantina", type: "buffet", booking: { id: "la-cantina", areaId: "resort" } },
    { name: "Rio Grande Bar", type: "lounge" },
    { name: "Starbucks at Hotel Santa Fe", type: "snacks" },
  ],
  "davy-crockett": [
    {
      name: "Crockett's Tavern",
      type: "buffet",
      booking: { id: "crocketts-tavern", areaId: "resort" },
    },
    { name: "Crockett's Saloon", type: "lounge" },
  ],
};
