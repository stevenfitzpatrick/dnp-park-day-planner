import { PARKS } from "@planner/planning-engine";
export const feedIdByRide: Record<string, string> = {
  "small-world": "ce87a0fe-c644-475e-abb6-9727e05cebff",
  dumbo: "46406e4a-4a02-4d30-89bc-ef1ed63c1ff9",
  "peter-pan": "7c5b2c2d-1082-4e5c-b155-dc492db16e6e",
  carousel: "ced30c44-9b79-45de-a8c9-6347298756c1",
  "tea-cups": "bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de",
  pirates: "0d822af0-bf02-47a7-bc29-672d2fa4f7ab",
  "big-thunder": "852d957c-382e-4afb-bb74-70c9a79055df",
  buzz: "03992704-698d-474b-a721-a5ac3498edb9",
  ratatouille: "73e1c590-ef8f-496c-bf6c-d7e7fde0c7df",
  crush: "f0d4b531-e291-471b-9527-00410c2bbd65",
};

const placesWithoutARideQueue = {
  "Adventure Isle": "63dfcdab-86c2-4185-99b1-5a353d81bb52",
  "Alice's Curious Labyrinth": "252b9b03-f770-4979-b3b2-f4ffecc3894d",
  "Frontierland Playground": "03871aa6-a0b5-41ee-8fd3-b2f4b8dccc79",
  "La Cabane des Robinson": "7e426533-7727-47e5-8c8e-0dcd46198e57",
  "La Galerie de la Belle au Bois Dormant": "38bafc85-cb48-488e-aa68-3e2d01ae6a10",
  "La Tanière du Dragon": "83fa9e7f-4a25-4bee-8e61-4fb8c59cd350",
  "Le Passage Enchanté d'Aladdin": "07782089-5e83-4bee-8a39-735818551844",
  "Les Mystères du Nautilus": "d8d9f62a-9fa3-4aae-a568-4225afc35924",
  "Pirate Galleon": "76e9e917-fe07-49d5-b604-f65d831210fa",
  "Pirates' Beach": "2aa73e46-8dcf-4201-b334-db31e6e6ca06",
  "Rustler Roundup Shootin' Gallery": "bcbd2214-0f75-4cae-8cff-087adf621330",
};

export const MAIN_STREET_VEHICLES_ID = "d6c61231-8f9b-40fa-943a-fe1454e185e7";

export const notRideIds: ReadonlySet<string> = new Set(Object.values(placesWithoutARideQueue));

export const parkByFeedId: ReadonlyMap<string, { id: string; name: string }> = new Map<
  string,
  { id: string; name: string }
>([
  ["dae968d5-630d-4719-8b06-3d107e944401", PARKS.disneyland],
  ["ca888437-ebb4-4d50-aed2-d227f7096968", PARKS.adventureWorld],
]);
