import {
  DISNEY_VILLAGE,
  type ListedRestaurant,
  restaurantsByHotel,
  restaurantsByLand,
  villageRestaurants,
} from "./restaurant-list.ts";

export type Place = {
  id: string;
  name: string;
  areaId: string;
  group?: string;
  idOnToday?: string;
};

const place = (id: string, name: string, areaId: string): Place => ({ id, name, areaId });
const bookable = (listed: ListedRestaurant[], group?: string) =>
  listed.flatMap(({ name, feedId = name, booking }) =>
    booking ? [{ ...booking, name, idOnToday: feedId, ...(group && { group }) }] : [],
  );

const bookableRestaurants = [
  ...bookable(Object.values(restaurantsByLand).flat()),
  ...bookable(villageRestaurants, DISNEY_VILLAGE),
  ...bookable(Object.values(restaurantsByHotel).flat(), "Disney hotels"),
].toSorted((a, b) => a.name.localeCompare(b.name));

export const restaurants: Place[] = bookableRestaurants;
export const characterRestaurants: Place[] = bookableRestaurants.filter(
  ({ hasCharacters }) => hasCharacters,
);

export const shows: Place[] = [
  place("celebration-in-arendelle", "A Celebration in Arendelle", "world-of-frozen"),
  place("mickey-and-the-magician", "Mickey and the Magician", "world-premiere"),
  place("stitch-live", "Stitch Live!", "world-premiere"),
  place("lion-king", "The Lion King: Rhythms of the Pride Lands", "frontierland"),
  place("together", "TOGETHER: a Pixar Musical Adventure", "world-premiere"),
];

export const fireworks: Place[] = [
  place("cascade-of-lights", "Disney Cascade of Lights", "adventure-way"),
  place("tales-of-magic", "Disney Tales of Magic", "main-street"),
];

export type Hotel = { id: string; name: string; hasExtraMagicTime: boolean };

export const hotels: Hotel[] = [
  { id: "disneyland-hotel", name: "Disneyland Hotel", hasExtraMagicTime: true },
  { id: "new-york", name: "Hotel New York", hasExtraMagicTime: true },
  { id: "newport-bay", name: "Newport Bay Club", hasExtraMagicTime: true },
  { id: "sequoia-lodge", name: "Sequoia Lodge", hasExtraMagicTime: true },
  { id: "cheyenne", name: "Hotel Cheyenne", hasExtraMagicTime: true },
  { id: "santa-fe", name: "Hotel Santa Fe", hasExtraMagicTime: true },
  { id: "davy-crockett", name: "Davy Crockett Ranch", hasExtraMagicTime: true },
  { id: "villages-nature", name: "Les Villages Nature Paris", hasExtraMagicTime: true },
  { id: "other", name: "Another hotel", hasExtraMagicTime: false },
];
