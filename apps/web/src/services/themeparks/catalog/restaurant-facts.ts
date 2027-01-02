import { PARKS } from "@planner/planning-engine";
import { type RestaurantType, restaurantsByLand } from "./restaurant-list.ts";
import { parkByFeedId } from "./ride-feed.ts";

const ELSEWHERE = `Elsewhere in ${PARKS.disneyland.name}`;
const DUPLICATE_OF_PLAZA_GARDENS = "e7e211f7-c1c5-466b-934a-d9891ba6547e";

export const restaurantTypes: { type: RestaurantType; name: string }[] = [
  { type: "table", name: "Table service" },
  { type: "buffet", name: "Buffet" },
  { type: "quick", name: "Quick service" },
  { type: "lounge", name: "Bars and lounges" },
  { type: "snacks", name: "Snacks and kiosks" },
  { type: "other", name: "Other places" },
];

const parkRestaurants = Object.entries(restaurantsByLand).flatMap(([land, restaurants]) =>
  restaurants.map((restaurant) => ({ ...restaurant, land })),
);
const byFeedId = new Map(parkRestaurants.map((restaurant) => [restaurant.feedId, restaurant]));
export const parkRestaurantNames = parkRestaurants.map(({ name }) => name);
export const landOfRestaurant = (id: string) => byFeedId.get(id)?.land;
export const restaurantNameFor = (id: string) => byFeedId.get(id)?.name;

const parkNames = new Set([...parkByFeedId.values()].map(({ name }) => name));
const isLand = (name: string) => !parkNames.has(name);
const places = Object.keys(restaurantsByLand);
export const landNames = [
  ...places.filter(isLand),
  ELSEWHERE,
  ...places.filter((name) => !isLand(name)),
];

export function restaurantFacts(
  id: string,
  parkFeedId: string,
): { land: string; type: RestaurantType } | null {
  const park = parkByFeedId.get(parkFeedId);
  if (!park || id === DUPLICATE_OF_PLAZA_GARDENS) return null;
  const listed = byFeedId.get(id);
  return listed
    ? { land: listed.land, type: listed.type }
    : { land: park.id === PARKS.disneyland.id ? ELSEWHERE : park.name, type: "other" };
}
