import { BedDouble, type LucideIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import cheyenneBadge from "../assets/hotels/cheyenne.svg";
import cheyenneDay from "../assets/hotels/cheyenne-day.webp";
import cheyenneNight from "../assets/hotels/cheyenne-night.webp";
import davyCrockettBadge from "../assets/hotels/davy-crockett.svg";
import davyCrockettDay from "../assets/hotels/davy-crockett-day.webp";
import davyCrockettNight from "../assets/hotels/davy-crockett-night.webp";
import disneylandHotelBadge from "../assets/hotels/disneyland-hotel.svg";
import disneylandHotelDay from "../assets/hotels/disneyland-hotel-day.webp";
import disneylandHotelNight from "../assets/hotels/disneyland-hotel-night.webp";
import newYorkBadge from "../assets/hotels/new-york.svg";
import newYorkDay from "../assets/hotels/new-york-day.webp";
import newYorkNight from "../assets/hotels/new-york-night.webp";
import newportBayBadge from "../assets/hotels/newport-bay.svg";
import newportBayDay from "../assets/hotels/newport-bay-day.webp";
import newportBayNight from "../assets/hotels/newport-bay-night.webp";
import santaFeBadge from "../assets/hotels/santa-fe.svg";
import santaFeDay from "../assets/hotels/santa-fe-day.webp";
import santaFeNight from "../assets/hotels/santa-fe-night.webp";
import sequoiaLodgeBadge from "../assets/hotels/sequoia-lodge.svg";
import sequoiaLodgeDay from "../assets/hotels/sequoia-lodge-day.webp";
import sequoiaLodgeNight from "../assets/hotels/sequoia-lodge-night.webp";
import type { Hotel } from "../data/places.ts";
import { theme } from "../state/theme.ts";

type HotelArt = { badge: string; light: string; dark: string };

const artByHotel = new Map<string, HotelArt>([
  [
    "disneyland-hotel",
    { badge: disneylandHotelBadge, light: disneylandHotelDay, dark: disneylandHotelNight },
  ],
  ["new-york", { badge: newYorkBadge, light: newYorkDay, dark: newYorkNight }],
  ["newport-bay", { badge: newportBayBadge, light: newportBayDay, dark: newportBayNight }],
  ["sequoia-lodge", { badge: sequoiaLodgeBadge, light: sequoiaLodgeDay, dark: sequoiaLodgeNight }],
  ["cheyenne", { badge: cheyenneBadge, light: cheyenneDay, dark: cheyenneNight }],
  ["santa-fe", { badge: santaFeBadge, light: santaFeDay, dark: santaFeNight }],
  ["davy-crockett", { badge: davyCrockettBadge, light: davyCrockettDay, dark: davyCrockettNight }],
]);

export function RoundIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="grid size-[32px] shrink-0 place-items-center rounded-full border border-line bg-paper text-muted">
      <Icon aria-hidden="true" size={18} />
    </span>
  );
}

export function HotelBadge({ hotelId }: { hotelId: string }) {
  const art = artByHotel.get(hotelId);
  if (!art) return <RoundIcon icon={BedDouble} />;
  return <img src={art.badge} alt="" width={32} height={32} className="size-[32px] shrink-0" />;
}

const pictureShapes = {
  whole: "h-auto rounded-2xl",
  banner: "aspect-2/1 rounded-t-[calc(var(--radius-3xl)-1px)] object-cover object-bottom",
};

export function HotelPicture({
  hotel,
  shape = "whole",
}: {
  hotel: Hotel;
  shape?: keyof typeof pictureShapes;
}) {
  const shade = useSyncExternalStore(theme.subscribe, theme.current);
  const art = artByHotel.get(hotel.id);
  if (!art) return null;
  return (
    <img
      src={art[shade]}
      alt={`Drawing of ${hotel.name}`}
      width={960}
      height={636}
      className={`w-full ${pictureShapes[shape]}`}
    />
  );
}
