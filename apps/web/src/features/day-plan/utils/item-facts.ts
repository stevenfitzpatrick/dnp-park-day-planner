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

const bookingTypes: Record<Booking["kind"], string> = {
  meal: "Meal",
  "character-meal": "Character meal",
  show: "Show",
  fireworks: "Fireworks",
  "character-meet": "Meet a character",
  "premier-access": "Premier Access",
};

const showTypes = { show: "Show", parade: "Parade", fireworks: "Fireworks" };

const sources: Record<Source, string> = {
  suggestion: "Suggested",
  stardust: "Suggested by Stardust",
  manual: "Added by you",
};

function typeOf({ kind, placeId, name }: DayEntry): string | null {
  if (kind === "show") return showTypes[kindOf(placeId ?? "", name)];
  return { ride: "Ride", meal: "Food", other: null }[kind];
}

const parkName = (id: string | undefined) => parkTickets.get(id ?? "")?.name;

const inPark = (parkId: string | undefined, spot: string | null | undefined) => {
  const isWholePark = spot === areaName(parkId ?? null);
  return [parkName(parkId), isWholePark ? null : spot];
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

function whereIsEntry({ kind, placeId }: DayEntry): (string | null | undefined)[] {
  if (!placeId) return [];
  if (kind === "ride") return inArea(ridePlaces.get(placeId)?.areaId ?? "");
  if (kind === "show") return inPark(parkOfShow(placeId), showFacts(placeId)?.venue);
  const land = landOfRestaurant(placeId);
  return land ? inPark(parkIdOfLand(land), land) : [outsideTheParks(placeId)];
}

const whereIsBooking = ({ title, placeId, areaId }: Booking) => {
  const outside = outsideTheParks(title);
  return outside ? [outside] : inArea(areaId, showFacts(placeId)?.venue);
};

/**
 * What it is, where it is and how it got into the day. Anything unknown is left out, and a booking still to
 * come already has a "Booked" tag.
 */
export function itemFacts({ entry, booking, state }: DayItem): string[] {
  const facts = entry
    ? [typeOf(entry), ...whereIsEntry(entry), entry.source && sources[entry.source]]
    : [bookingTypes[booking.kind], ...whereIsBooking(booking), state === "done" && "Booked"];
  return [...new Set(facts.filter((fact) => typeof fact === "string"))];
}
