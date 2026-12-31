import { hotelsWithRestaurants } from "../data/hotel-restaurants.ts";
import { DISNEY_VILLAGE, landOfRestaurant, villageRestaurants } from "../data/restaurant-facts.ts";
import { ridePlaces } from "../data/ride-places.ts";
import { showFacts } from "../data/show-facts.ts";
import type { DayItem } from "./day-plan.ts";
import type { DayEntry, Source } from "./my-day.ts";
import { kindOf } from "./performances.ts";
import type { Booking } from "./trip.ts";
import { areaName } from "./whats-next.ts";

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
  manual: "Added by you",
};

function typeOf({ kind, placeId, name }: DayEntry): string | null {
  if (kind === "show") return showTypes[kindOf(placeId ?? "", name)];
  return { ride: "Ride", meal: "Food", other: null }[kind];
}

const restaurantPlace = (id: string) =>
  landOfRestaurant(id) ??
  (villageRestaurants.some(({ name }) => name === id)
    ? DISNEY_VILLAGE
    : hotelsWithRestaurants.find(({ places }) => places.some(({ name }) => name === id))?.hotel
        .name);

function placeOf({ kind, placeId }: DayEntry): string | null {
  if (!placeId) return null;
  if (kind === "ride") return areaName(ridePlaces.get(placeId)?.areaId ?? null);
  if (kind === "show") return showFacts(placeId)?.venue ?? null;
  return restaurantPlace(placeId) ?? null;
}

/** What it is, where it is and how it got into the day. Anything unknown is left out. */
export function itemFacts({ entry, booking }: DayItem): string[] {
  const facts = entry
    ? [typeOf(entry), placeOf(entry), entry.source && sources[entry.source]]
    : [
        bookingTypes[booking.kind],
        showFacts(booking.placeId)?.venue ?? areaName(booking.areaId),
        "Booked",
      ];
  return facts.filter((fact) => fact !== null);
}
