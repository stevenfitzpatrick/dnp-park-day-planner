import { Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { restaurantNameFor } from "../data/restaurant-facts.ts";
import { HotelBadge, RoundIcon } from "./hotel-art.tsx";

const files = import.meta.glob<string>("../assets/restaurants/*.svg", {
  eager: true,
  import: "default",
  query: "?no-inline",
});

const fileNameFor = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const restaurantBadge = (name: string) =>
  files[`../assets/restaurants/${fileNameFor(name)}.svg`];

type NamedPlace = { id: string; name: string };

function SameSize({ children }: { children: ReactNode }) {
  return <span className="grid size-[36px] shrink-0 place-items-center">{children}</span>;
}

export function RestaurantBadge({ place: { id, name } }: { place: NamedPlace }) {
  const badge = restaurantBadge(restaurantNameFor(id) ?? name);
  if (!badge)
    return (
      <SameSize>
        <RoundIcon icon={Utensils} />
      </SameSize>
    );
  return (
    <img
      src={badge}
      alt=""
      width={36}
      height={36}
      loading="lazy"
      className="size-[36px] shrink-0"
    />
  );
}

const hotelByRestaurant = new Map([
  ["downtown-restaurant", "new-york"],
  ["manhattan-restaurant", "new-york"],
  ["royal-banquet", "disneyland-hotel"],
  ["table-de-lumiere", "disneyland-hotel"],
  ["yacht-club", "newport-bay"],
]);
const longerNames = new Map([
  ["agrabah-cafe", "Agrabah Café Restaurant"],
  ["billy-bobs", "Billy Bob's Country Western Saloon"],
]);

export function BookingPlaceBadge({ place }: { place: NamedPlace }) {
  const hotelId = hotelByRestaurant.get(place.id);
  if (hotelId)
    return (
      <SameSize>
        <HotelBadge hotelId={hotelId} />
      </SameSize>
    );
  return <RestaurantBadge place={{ ...place, name: longerNames.get(place.id) ?? place.name }} />;
}
