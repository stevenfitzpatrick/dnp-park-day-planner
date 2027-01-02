import { PARKS } from "@planner/planning-engine";
import { showFacts } from "@/features/entertainment/data/show-facts.ts";
import {
  areaName,
  parkIdOfArea,
  parkIdOfLand,
} from "@/features/recommendations/utils/whats-next.ts";
import { parkTickets } from "@/features/resort/components/park-tickets.ts";
import type { Booking } from "@/features/trips/utils/trip.ts";
import { hotelsWithRestaurants } from "@/services/themeparks/catalog/hotel-restaurants.ts";
import { landOfRestaurant } from "@/services/themeparks/catalog/restaurant-facts.ts";
import {
  DISNEY_VILLAGE,
  villageRestaurants,
} from "@/services/themeparks/catalog/restaurant-list.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import { kindOf } from "@/services/themeparks/performances.ts";
import type { DayEntry, Source } from "../state/my-day.ts";
import type { DayItem } from "./day-plan.ts";

const bookingTypes = {
  meal: "Meal",
  "character-meal": "Character meal",
  show: "Show",
  fireworks: "Fireworks",
  "character-meet": "Meet a character",
  "premier-access": "Premier Access",
} as const satisfies Record<Booking["kind"], string>;

const showTypes = { show: "Show", parade: "Parade", fireworks: "Fireworks" } as const;

const sources = {
  suggestion: "Suggested",
  stardust: "Suggested by Stardust",
  manual: "Added by you",
} as const satisfies Record<Source, string>;

export type ItemType =
  | (typeof bookingTypes)[Booking["kind"]]
  | (typeof showTypes)[keyof typeof showTypes]
  | "Ride"
  | "Food";

export type ItemSource = (typeof sources)[Source] | "Booked";

export type ItemFacts = {
  type: ItemType | null;
  parkId: string | null;
  place: string | null;
  source: ItemSource | null;
};

type Where = Pick<ItemFacts, "parkId" | "place">;

const nowhere: Where = { parkId: null, place: null };

function typeOf({ kind, placeId, name }: DayEntry): ItemType | null {
  if (kind === "show") return showTypes[kindOf(placeId ?? "", name)];
  if (kind === "other") return null;
  return kind === "ride" ? "Ride" : "Food";
}

const inPark = (parkId: string | undefined, spot: string | null | undefined): Where => {
  const isWholePark = spot === areaName(parkId ?? null);
  return {
    parkId: parkId && parkTickets.has(parkId) ? parkId : null,
    place: isWholePark ? null : (spot ?? null),
  };
};

const inArea = (areaId: string, spot = areaName(areaId)) => inPark(parkIdOfArea(areaId), spot);

const plainName = (name: string) => name.replace(/^The /, "");
const sitsIn = (places: { name: string }[], wanted: string) =>
  places.some(({ name }) => plainName(name) === plainName(wanted));

const outsideTheParks = (name: string) =>
  sitsIn(villageRestaurants, name)
    ? DISNEY_VILLAGE
    : hotelsWithRestaurants.find(({ places }) => sitsIn(places, name))?.hotel.name;

/** The live feed's codes start with the park's number. */
const parkOfShow = (code: string) =>
  code.startsWith("P1")
    ? PARKS.disneyland.id
    : code.startsWith("P2")
      ? PARKS.adventureWorld.id
      : undefined;

function whereIsEntry({ kind, placeId }: DayEntry): Where {
  if (!placeId) return nowhere;
  if (kind === "ride") return inArea(ridePlaces.get(placeId)?.areaId ?? "");
  if (kind === "show") return inPark(parkOfShow(placeId), showFacts(placeId)?.venue);
  const land = landOfRestaurant(placeId);
  if (land) return inPark(parkIdOfLand(land), land);
  return { parkId: null, place: outsideTheParks(placeId) ?? null };
}

const whereIsBooking = ({ title, placeId, areaId }: Booking): Where => {
  const outside = outsideTheParks(title);
  return outside ? { parkId: null, place: outside } : inArea(areaId, showFacts(placeId)?.venue);
};

/**
 * What it is, where it is and how it got into the day. Anything unknown is null, and a booking still to
 * come already has a "Booked" tag.
 */
export function itemFacts({ entry, booking, state }: DayItem): ItemFacts {
  if (entry)
    return {
      type: typeOf(entry),
      ...whereIsEntry(entry),
      source: entry.source && sources[entry.source],
    };
  return {
    type: bookingTypes[booking.kind],
    ...whereIsBooking(booking),
    source: state === "done" ? "Booked" : null,
  };
}
