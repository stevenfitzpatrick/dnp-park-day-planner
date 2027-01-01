import { parkByFeedId } from "./ride-feed.ts";

export type RestaurantType = "table" | "buffet" | "quick" | "lounge" | "snacks" | "other";

const ELSEWHERE = "Elsewhere in Disneyland Park";
const DISNEYLAND_PARK = "disneyland-park";
const DUPLICATE_OF_PLAZA_GARDENS = "e7e211f7-c1c5-466b-934a-d9891ba6547e";

const feedIdsByLandAndType: Record<
  string,
  Partial<Record<RestaurantType, Record<string, string>>>
> = {
  "Main Street, U.S.A.": {
    table: {
      "Walt’s": "ca17a056-3f23-41d2-babb-af6b178a9456",
    },
    buffet: {
      "Plaza Gardens Restaurant": "5b492a0f-7c9f-4c82-b6dc-4d1be20f7b1e",
    },
    quick: {
      "Casey’s Corner": "d5c26c67-691b-4250-985f-fdda5e5ac233",
      "Market House Deli": "5b3c8ce8-e773-4f4c-a508-cadde75188ce",
    },
    snacks: {
      "Cable Car Bake Shop": "98e395e6-4a32-4995-98f2-ff766d86c368",
      "Cookie Kitchen": "b1d843de-80b6-4ee1-bfd4-54d40f6026e7",
      "The Gibson Girl Ice Cream Parlour": "5ae7196f-3096-478b-b602-b8fe49d964ea",
      "The Ice Cream Company": "678d76cf-6b24-40ec-a536-26c3667745e8",
      "Victoria’s Home-Style Restaurant": "f47b8d8b-a5a7-4f8c-a1ef-759621a5ee81",
    },
  },
  Frontierland: {
    table: {
      "Silver Spur Steakhouse": "222aa656-ac33-457c-8193-7c625949f40e",
      "The Lucky Nugget Saloon": "04123960-2968-4bea-ac47-c9aeba4ed581",
    },
    quick: {
      "Casa de Coco": "e133de74-a086-4991-9ad9-6b72368447bd",
      "Cowboy Cookout Barbecue": "4b2f71bd-332b-478c-8cd0-8627b3ec13fc",
      "Critter Corral": "2060c5ac-2ca2-48d0-9772-8f1b5fd3a702",
      "Last Chance Cafe": "ac95f062-776b-48d9-bc77-869a9307dac7",
    },
    snacks: {
      "Overland Trail Cafe": "ee25803b-51b1-4c67-86c3-eb4121c2ca8c",
    },
  },
  Adventureland: {
    table: {
      "Captain Jack's": "8598d1c9-9693-4b10-a7a8-50077ba62a3f",
    },
    buffet: {
      "Agrabah Café Restaurant": "3a91b818-cb5f-4900-b93e-c67e25f5956d",
    },
    quick: {
      "Colonel Hathi’s Outpost Restaurant": "c8e304bd-876d-46e2-a412-7f8bc1e73a09",
      "Restaurant Hakuna Matata": "98e16089-4a95-4565-830a-faf5f730272d",
    },
    snacks: {
      "Café de la Brousse": "dd0f02c0-3714-47e2-b761-086cd752b207",
      "Cool Post": "3954d4fe-3420-4df8-926c-aa2b0cc89853",
    },
  },
  Fantasyland: {
    table: {
      "Auberge de Cendrillon": "616bc6d6-5a14-4d39-90c3-88f6d61e5fd6",
    },
    quick: {
      "Au Chalet de la Marionnette": "e9124220-9699-4014-8e65-06cad9814a5b",
      "Pizzeria Bella Notte": "4a0db383-6bb7-49e2-bc1e-06997e65325f",
      "Toad Hall Restaurant": "d0f981f2-9813-45a4-a623-a34380247b62",
    },
    snacks: {
      "L'Arbre Enchanté": "5bd7aa6a-69f5-443a-8c8a-e007678336d8",
      "March Hare Refreshments": "c7773e1f-c75d-4ab8-b6e6-a797abfa82d9",
      "The Old Mill": "4459f001-9dfe-4ddc-844a-6ae0e7bc36d5",
    },
  },
  Discoveryland: {
    quick: {
      "Café Hyperion": "2683a803-03c4-48b6-9bbd-a7298400a675",
    },
    snacks: {
      "Cool Station": "ef54a7f3-8276-4879-a431-0b9f9219ac78",
      "Rocket Café": "69ab4a1d-725e-4bdc-8284-7c076001b523",
    },
  },
  "Disney Adventure World": {
    table: {
      "Bistrot Chez Rémy": "6528b0e3-0e49-44f8-a2ca-b135a4d267a4",
      "The Regal View Restaurant": "ff75413f-edee-4f9c-a9e8-0da580d127e2",
    },
    buffet: {
      "PYM Kitchen": "5f492609-5f79-4ca2-a3ca-39cdd0438739",
    },
    quick: {
      "Café Luminosity": "b346283b-5b8a-4d9f-b0ae-445ad2a13853",
      "La Terrasse Panoramique": "fc6dcafb-0ca7-42eb-9da8-ca6efd3c3806",
      "Nordic Crowns Tavern": "9ee859db-2623-4ba3-8b40-ef32972cb8ee",
      "Stark Factory": "7dae6b67-0da8-4cb6-8e6e-fb2c2f262a4d",
      "Super Diner": "80283731-cd16-42fe-860e-28c70de9e59c",
      "The Hollywood Gardens Restaurant": "d75b7092-0bf9-4a94-bef9-2c9979b8a889",
    },
    lounge: {
      "The Regal View Lounge": "37588b4a-f847-4fb1-a6c0-6fabd2aa5cba",
    },
    snacks: {
      "Chez Berlioz": "54b320f7-6063-4738-a92f-166ac1c5c3a4",
      "Chez Marie": "47afeb9c-2c88-4c71-bbeb-4aeb19361c04",
      "Chez Toulouse": "2325d6b6-e32a-4fb9-b805-5963b1cbcd64",
      "FAN-tastic Food Truck": "679f0091-d7f9-4b09-85bf-75827abb6219",
      "Ice Cream Creations": "2d2e9053-4eba-4d44-a343-f88570c0513f",
      "Laugh’N' Go!": "1c04ec07-13c2-4d83-af15-6d9bac387db1",
      Searchlight: "20e0430d-a0d4-4bbf-a5da-b6cff3ffd23a",
      "Speciality Ice Cream": "290f42d3-46bd-4cd1-b69d-891788b0afdb",
      "WEB Food Truck": "460759ef-bceb-4e07-bdaa-7d1ab81e1413",
    },
  },
};

export const restaurantTypes: { type: RestaurantType; name: string }[] = [
  { type: "table", name: "Table service" },
  { type: "buffet", name: "Buffet" },
  { type: "quick", name: "Quick service" },
  { type: "lounge", name: "Bars and lounges" },
  { type: "snacks", name: "Snacks and kiosks" },
  { type: "other", name: "Other places" },
];

const typeCalled = (word: string) =>
  restaurantTypes.find(({ type }) => type === word)?.type ?? "other";

const factsByFeedId = new Map(
  Object.entries(feedIdsByLandAndType).flatMap(([land, byType]) =>
    Object.entries(byType).flatMap(([type, restaurants]) =>
      Object.values(restaurants).map((id) => [id, { land, type: typeCalled(type) }] as const),
    ),
  ),
);

const nameByFeedId = new Map(
  Object.values(feedIdsByLandAndType).flatMap((byType) =>
    Object.values(byType).flatMap((restaurants) =>
      Object.entries(restaurants).map(([name, id]) => [id, name] as const),
    ),
  ),
);
export const parkRestaurants = [...nameByFeedId].map(([id, name]) => ({
  name,
  type: factsByFeedId.get(id)?.type ?? "other",
}));
export const parkRestaurantNames = parkRestaurants.map(({ name }) => name);
export const landOfRestaurant = (id: string) => factsByFeedId.get(id)?.land;
export const restaurantNameFor = (id: string) => nameByFeedId.get(id);

const parkNames = new Set([...parkByFeedId.values()].map(({ name }) => name));
const isLand = (name: string) => !parkNames.has(name);
const places = Object.keys(feedIdsByLandAndType);
export const landNames = [
  ...places.filter(isLand),
  ELSEWHERE,
  ...places.filter((name) => !isLand(name)),
];

export function restaurantFacts(id: string, parkFeedId: string) {
  const park = parkByFeedId.get(parkFeedId);
  if (!park || id === DUPLICATE_OF_PLAZA_GARDENS) return null;
  return (
    factsByFeedId.get(id) ?? {
      land: park.id === DISNEYLAND_PARK ? ELSEWHERE : park.name,
      type: "other" as const,
    }
  );
}

export type TypedInPlace = { name: string; type: RestaurantType; closedBefore?: string };

export const DISNEY_VILLAGE = "Disney Village";
export const villageRestaurants: TypedInPlace[] = [
  { name: "Annette's Diner", type: "table", closedBefore: "2027-03-01" },
  { name: "Brasserie Rosalie", type: "table" },
  { name: "Casa Giulia", type: "table" },
  { name: "Sports Bar & Lounge", type: "table" },
  { name: "The Royal Pub", type: "table" },
  { name: "The Steakhouse", type: "table" },
  { name: "Billy Bob's Buffet", type: "buffet" },
  { name: "La Grange at Billy Bob's", type: "buffet" },
  { name: "Earl of Sandwich", type: "quick" },
  { name: "Five Guys", type: "quick" },
  { name: "Giulia Express", type: "quick" },
  { name: "Le Comptoir", type: "quick" },
  { name: "McDonald's", type: "quick" },
  { name: "Vapiano", type: "quick" },
  { name: "Billy Bob's Country Western Saloon", type: "lounge" },
  { name: "Starbucks Coffee", type: "snacks" },
];
