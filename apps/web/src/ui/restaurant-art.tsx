import { Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { restaurantNameFor } from "../data/restaurant-facts.ts";
import { RoundIcon } from "./hotel-art.tsx";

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

const badgeOf = ({ id, name }: NamedPlace) => restaurantBadge(restaurantNameFor(id) ?? name);

export function MenuCrest({ place }: { place: NamedPlace }) {
  const badge = badgeOf(place);
  if (!badge) return null;
  return <img src={badge} alt="" width={52} height={52} className="size-[52px] shrink-0" />;
}

export function RestaurantBadge({ place }: { place: NamedPlace }) {
  const badge = badgeOf(place);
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

const listedNames = new Map([
  ["agrabah-cafe", "Agrabah Café Restaurant"],
  ["billy-bobs", "Billy Bob's Country Western Saloon"],
  ["royal-banquet", "Royal Banquet"],
]);

export function BookingPlaceBadge({ place }: { place: NamedPlace }) {
  return <RestaurantBadge place={{ ...place, name: listedNames.get(place.id) ?? place.name }} />;
}
