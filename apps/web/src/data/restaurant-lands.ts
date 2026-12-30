import { parkByFeedId } from "./ride-feed.ts";

const feedIdsByLand: Record<string, Record<string, string>> = {
  "Main Street, U.S.A.": {
    "Cable Car Bake Shop": "98e395e6-4a32-4995-98f2-ff766d86c368",
    "Casey’s Corner": "d5c26c67-691b-4250-985f-fdda5e5ac233",
    "Character Dining at Plaza Gardens Restaurant": "e7e211f7-c1c5-466b-934a-d9891ba6547e",
    "Cookie Kitchen": "b1d843de-80b6-4ee1-bfd4-54d40f6026e7",
    "Market House Deli": "5b3c8ce8-e773-4f4c-a508-cadde75188ce",
    "Plaza Gardens Restaurant": "5b492a0f-7c9f-4c82-b6dc-4d1be20f7b1e",
    "The Gibson Girl Ice Cream Parlour": "5ae7196f-3096-478b-b602-b8fe49d964ea",
    "The Ice Cream Company": "678d76cf-6b24-40ec-a536-26c3667745e8",
    "Victoria’s Home-Style Restaurant": "f47b8d8b-a5a7-4f8c-a1ef-759621a5ee81",
    "Walt’s": "ca17a056-3f23-41d2-babb-af6b178a9456",
  },
  Frontierland: {
    "Casa de Coco": "e133de74-a086-4991-9ad9-6b72368447bd",
    "Cowboy Cookout Barbecue": "4b2f71bd-332b-478c-8cd0-8627b3ec13fc",
    "Last Chance Cafe": "ac95f062-776b-48d9-bc77-869a9307dac7",
    "Silver Spur Steakhouse": "222aa656-ac33-457c-8193-7c625949f40e",
    "The Lucky Nugget Saloon": "04123960-2968-4bea-ac47-c9aeba4ed581",
  },
  Adventureland: {
    "Agrabah Café Restaurant": "3a91b818-cb5f-4900-b93e-c67e25f5956d",
    "Café de la Brousse": "dd0f02c0-3714-47e2-b761-086cd752b207",
    "Captain Jack's": "8598d1c9-9693-4b10-a7a8-50077ba62a3f",
    "Colonel Hathi’s Outpost Restaurant": "c8e304bd-876d-46e2-a412-7f8bc1e73a09",
    "Restaurant Hakuna Matata": "98e16089-4a95-4565-830a-faf5f730272d",
  },
  Fantasyland: {
    "Au Chalet de la Marionnette": "e9124220-9699-4014-8e65-06cad9814a5b",
    "Auberge de Cendrillon": "616bc6d6-5a14-4d39-90c3-88f6d61e5fd6",
    "March Hare Refreshments": "c7773e1f-c75d-4ab8-b6e6-a797abfa82d9",
    "Pizzeria Bella Notte": "4a0db383-6bb7-49e2-bc1e-06997e65325f",
    "The Old Mill": "4459f001-9dfe-4ddc-844a-6ae0e7bc36d5",
    "Toad Hall Restaurant": "d0f981f2-9813-45a4-a623-a34380247b62",
  },
  Discoveryland: {
    "Café Hyperion": "2683a803-03c4-48b6-9bbd-a7298400a675",
  },
};

const landByFeedId = new Map(
  Object.entries(feedIdsByLand).flatMap(([land, restaurants]) =>
    Object.values(restaurants).map((id) => [id, land] as const),
  ),
);

const DISNEYLAND_PARK = "disneyland-park";
const ELSEWHERE = "Elsewhere in Disneyland Park";

export const landNames = [
  ...Object.keys(feedIdsByLand),
  ELSEWHERE,
  ...[...parkByFeedId.values()].flatMap(({ id, name }) => (id === DISNEYLAND_PARK ? [] : [name])),
];

export function landOf(restaurantId: string, parkFeedId: string): string | null {
  const park = parkByFeedId.get(parkFeedId);
  if (!park) return null;
  return park.id === DISNEYLAND_PARK ? (landByFeedId.get(restaurantId) ?? ELSEWHERE) : park.name;
}
