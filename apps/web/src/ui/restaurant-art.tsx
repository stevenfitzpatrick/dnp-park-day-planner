import { Utensils } from "lucide-react";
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

const badgeOf = ({ id, name }: NamedPlace) => restaurantBadge(restaurantNameFor(id) ?? name);

const badgeSizes = { 32: "size-[32px]", 36: "size-[36px]", 52: "size-[52px]" };

export function MenuCrest({ place }: { place: NamedPlace }) {
  const badge = badgeOf(place);
  if (!badge) return null;
  return <img src={badge} alt="" width={52} height={52} className="size-[52px] shrink-0" />;
}

export function RestaurantBadge({
  place,
  size = 36,
}: {
  place: NamedPlace;
  size?: keyof typeof badgeSizes;
}) {
  const badge = badgeOf(place);
  if (!badge)
    return (
      <span className={`grid shrink-0 place-items-center ${badgeSizes[size]}`}>
        <RoundIcon icon={Utensils} />
      </span>
    );
  return (
    <img
      src={badge}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={`shrink-0 ${badgeSizes[size]}`}
    />
  );
}

const listedNames = new Map([
  ["agrabah-cafe", "Agrabah Café Restaurant"],
  ["billy-bobs", "Billy Bob's Country Western Saloon"],
  ["royal-banquet", "Royal Banquet"],
]);

export function BookingPlaceBadge({ place }: { place: NamedPlace }) {
  return (
    <RestaurantBadge
      place={{ ...place, name: listedNames.get(place.id) ?? place.name }}
      size={32}
    />
  );
}
