import { hotels } from "./places.ts";
import { restaurantsByHotel } from "./restaurant-list.ts";

export const hotelsWithRestaurants = hotels.flatMap((hotel) => {
  const places = restaurantsByHotel[hotel.id];
  return places ? [{ hotel, places }] : [];
});
export const hotelRestaurants = hotelsWithRestaurants.flatMap(({ places }) => places);
