import { formatParisTime, parisDate } from "@planner/planning-engine";
import { sampleSnapshot } from "@planner/planning-engine/fixtures";
import {
  characterRestaurants,
  fireworks,
  type Place,
  restaurants,
  shows,
} from "@/services/themeparks/catalog/places.ts";
import type { BookingDraft } from "../state/booking-draft.tsx";
import type { Booking } from "./trip.ts";

type Kind = Booking["kind"];

type KindDetails = {
  add: string;
  heading: string;
  name: string;
  places: Place[];
  forPeople: boolean;
  duration: number;
  early: number;
};

export const kinds: Record<Kind, KindDetails> = {
  meal: {
    add: "Table",
    heading: "table booking",
    name: "Restaurant",
    places: restaurants,
    forPeople: true,
    duration: 60,
    early: 10,
  },
  "character-meal": {
    add: "Character meal",
    heading: "character meal",
    name: "Restaurant",
    places: characterRestaurants,
    forPeople: true,
    duration: 90,
    early: 10,
  },
  show: {
    add: "Show",
    heading: "show booking",
    name: "Show",
    places: shows,
    forPeople: false,
    duration: 30,
    early: 20,
  },
  fireworks: {
    add: "Fireworks",
    heading: "fireworks booking",
    name: "Fireworks",
    places: fireworks,
    forPeople: false,
    duration: 30,
    early: 30,
  },
  "character-meet": {
    add: "Character meet",
    heading: "character meet",
    name: "Character",
    places: [],
    forPeople: false,
    duration: 15,
    early: 10,
  },
  "premier-access": {
    add: "Premier Access",
    heading: "Premier Access booking",
    name: "Ride",
    places: sampleSnapshot.activities,
    forPeople: false,
    duration: 15,
    early: 5,
  },
};
export const kindOrder = [
  "meal",
  "character-meal",
  "show",
  "fireworks",
  "character-meet",
  "premier-access",
] as const;

export const ELSEWHERE = "elsewhere";

export const newDraft = (kind: Kind, day: string, partySize: number): BookingDraft => ({
  id: null,
  kind,
  title: "",
  day,
  startedOnDay: day,
  time: "",
  choice: kinds[kind].places.length > 0 ? "" : ELSEWHERE,
  placeId: "",
  areaId: "",
  durationMinutes: kinds[kind].duration,
  arrivalBufferMinutes: kinds[kind].early,
  partySize: kind === "character-meal" ? partySize : null,
});

export const toDraft = ({ startsAt, ...booking }: Booking): BookingDraft => ({
  ...booking,
  day: parisDate(startsAt),
  startedOnDay: parisDate(startsAt),
  time: formatParisTime(startsAt),
  choice: kinds[booking.kind].places.find((p) => p.id === booking.placeId)?.id ?? ELSEWHERE,
});
