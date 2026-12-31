import { hotels } from "./places.ts";
import type { TypedInPlace } from "./restaurant-facts.ts";

const placesByHotel: Record<string, TypedInPlace[]> = {
  "disneyland-hotel": [
    { name: "La Forêt Secrète", type: "table" },
    { name: "La Table de Lumière", type: "table" },
    { name: "Royal Banquet", type: "buffet" },
    { name: "Fleur de Lys Bar", type: "lounge" },
  ],
  "new-york": [
    { name: "Manhattan Restaurant", type: "table" },
    { name: "Downtown Restaurant", type: "buffet" },
    { name: "Bleecker Street Lounge", type: "lounge" },
    { name: "Skyline Bar", type: "lounge" },
  ],
  "newport-bay": [
    { name: "Yacht Club", type: "table" },
    { name: "Cape Cod", type: "buffet" },
    { name: "Captain's Quarters", type: "lounge" },
  ],
  "sequoia-lodge": [
    { name: "Beaver Creek Tavern", type: "buffet" },
    { name: "Hunter's Grill", type: "buffet" },
    { name: "Redwood Bar and Lounge", type: "lounge" },
  ],
  cheyenne: [
    { name: "Chuck Wagon Café", type: "buffet" },
    { name: "Red Garter Saloon", type: "lounge" },
    { name: "Starbucks at Hotel Cheyenne", type: "snacks" },
  ],
  "santa-fe": [
    { name: "La Cantina", type: "buffet" },
    { name: "Rio Grande Bar", type: "lounge" },
    { name: "Starbucks at Hotel Santa Fe", type: "snacks" },
  ],
  "davy-crockett": [
    { name: "Crockett's Tavern", type: "buffet" },
    { name: "Crockett's Saloon", type: "lounge" },
  ],
};

export const hotelsWithRestaurants = hotels.flatMap((hotel) => {
  const places = placesByHotel[hotel.id];
  return places ? [{ hotel, places }] : [];
});
export const hotelRestaurants = hotelsWithRestaurants.flatMap(({ places }) => places);
