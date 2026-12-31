import { parisDate, parisTimeToInstant, toMs } from "@planner/planning-engine";
import { feedIdByRide } from "../data/ride-feed.ts";
import type { DayEntry } from "../state/my-day.ts";
import { type Booking, newTrip, type Plan } from "../state/trip.ts";

export type Saved = { trips: Plan[]; entries: DayEntry[]; favouriteRideIds: string[] };

export type Moment = {
  id: string;
  name: string;
  about: string;
  opensAt: "/app" | "/today" | "/rides" | "/trip";
  /** What is in their account. Null for someone who never signs in. */
  saved: ((now: string) => Saved) | null;
};

export type Visitor = { name: string; about: string; moments: Moment[] };

const nothing: Saved = { trips: [], entries: [], favouriteRideIds: [] };

function dayAfter(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

type Venue = Pick<Booking, "title" | "kind" | "placeId" | "areaId" | "durationMinutes">;

const plazaGardens: Venue = {
  title: "Plaza Gardens Restaurant",
  kind: "meal",
  placeId: "plaza-gardens",
  areaId: "main-street",
  durationMinutes: 75,
};
const bistrotChezRemy: Venue = {
  title: "Bistrot Chez Rémy",
  kind: "meal",
  placeId: "bistrot-chez-remy",
  areaId: "worlds-of-pixar",
  durationMinutes: 75,
};
const princessLunch: Venue = {
  title: "Auberge de Cendrillon",
  kind: "character-meal",
  placeId: "auberge-de-cendrillon",
  areaId: "fantasyland",
  durationMinutes: 90,
};
const lionKing: Venue = {
  title: "The Lion King: Rhythms of the Pride Lands",
  kind: "show",
  placeId: "lion-king",
  areaId: "frontierland",
  durationMinutes: 30,
};

const booking = (venue: Venue, day: string, time: string, partySize: number): Booking => ({
  ...venue,
  id: crypto.randomUUID(),
  startsAt: parisTimeToInstant(day, time),
  arrivalBufferMinutes: 10,
  partySize,
});

const ride = (id: string, name: string) => ({
  kind: "ride" as const,
  placeId: feedIdByRide[id] ?? null,
  name,
});
const caseysCorner = {
  kind: "meal" as const,
  placeId: "d5c26c67-691b-4250-985f-fdda5e5ac233",
  name: "Casey’s Corner",
};

const entriesOn = (
  day: string,
  now: string,
  things: [time: string, thing: Pick<DayEntry, "kind" | "placeId" | "name">][],
): DayEntry[] =>
  things.map(([time, thing]) => {
    const at = parisTimeToInstant(day, time);
    const status = toMs(at) <= toMs(now) ? "done" : "planned";
    return { ...thing, id: crypto.randomUUID(), day, at, status };
  });

const [firstAdult, secondAdult] = newTrip.plan.party;
const twoAdults = [firstAdult, secondAdult].filter((adult) => adult !== undefined);

const dayTrip = (day: string): Plan => ({
  ...newTrip.plan,
  dates: { first: day, last: day },
  stay: { ...newTrip.plan.stay, ticket: "one-park" },
  parkByDay: { [day]: "disneyland-park" },
  party: twoAdults,
  bookings: [booking(plazaGardens, day, "12:30", twoAdults.length)],
});

const familyParty: Plan["party"] = [
  ...twoAdults,
  { id: "child-1", kind: "child", label: "Child 1", heightCm: 124, ageYears: 8 },
  { id: "child-2", kind: "child", label: "Child 2", heightCm: null, ageYears: 5 },
];

const fourDays = (first: string): Plan => ({
  ...newTrip.plan,
  dates: { first, last: dayAfter(first, 3) },
  arrivesAt: parisTimeToInstant(first, "11:00"),
  leavesAt: parisTimeToInstant(dayAfter(first, 3), "17:00"),
  stay: {
    hotelId: "newport-bay",
    extraMagicTime: true,
    breakfast: "hotel",
    ticket: "both-parks",
  },
  party: familyParty,
  bookings: [
    booking(bistrotChezRemy, first, "18:30", familyParty.length),
    booking(princessLunch, dayAfter(first, 1), "12:15", familyParty.length),
    booking(lionKing, dayAfter(first, 1), "16:00", familyParty.length),
    booking(plazaGardens, dayAfter(first, 2), "18:00", familyParty.length),
  ],
});

const familyFavourites = ["crush", "peter-pan", "big-thunder"].flatMap(
  (id) => feedIdByRide[id] ?? [],
);

export const visitors: Visitor[] = [
  {
    name: "Single day casual",
    about: "In the park today, here for information and ideas. Never records anything.",
    moments: [
      {
        id: "single-day-casual",
        name: "In the park",
        about: "Not signed in, nothing saved.",
        opensAt: "/app",
        saved: null,
      },
    ],
  },
  {
    name: "Single day planner",
    about: "In the park for one day, and uses the app to plan and record it.",
    moments: [
      {
        id: "single-day-planner-ready",
        name: "Trip made beforehand",
        about: "A trip for today only, with lunch booked and a day under way.",
        opensAt: "/app",
        saved: (now) => {
          const today = parisDate(now);
          return {
            trips: [dayTrip(today)],
            entries: entriesOn(today, now, [
              ["10:05", ride("peter-pan", "Peter Pan's Flight")],
              ["11:10", ride("pirates", "Pirates of the Caribbean")],
              ["15:15", ride("big-thunder", "Big Thunder Mountain")],
            ]),
            favouriteRideIds: [],
          };
        },
      },
      {
        id: "single-day-planner-new",
        name: "Starting on the day",
        about: "Signed in with nothing saved. The first thing they add should start their trip.",
        opensAt: "/app",
        saved: () => nothing,
      },
    ],
  },
  {
    name: "Trip planner",
    about: "Makes the trip first, browses until it starts, then records everything.",
    moments: [
      {
        id: "trip-planner-before",
        name: "Before the trip",
        about: "Four days, a month away, with hotel, bookings and favourite rides.",
        opensAt: "/trip",
        saved: (now) => ({
          trips: [fourDays(dayAfter(parisDate(now), 30))],
          entries: [],
          favouriteRideIds: familyFavourites,
        }),
      },
      {
        id: "trip-planner-during",
        name: "On the trip",
        about: "The same trip on its second day. Yesterday is recorded, today is under way.",
        opensAt: "/app",
        saved: (now) => {
          const today = parisDate(now);
          const yesterday = dayAfter(today, -1);
          return {
            trips: [fourDays(yesterday)],
            entries: [
              ...entriesOn(yesterday, now, [
                ["12:10", caseysCorner],
                ["13:25", ride("small-world", "It's a Small World")],
                ["14:40", ride("dumbo", "Dumbo the Flying Elephant")],
                ["17:20", ride("ratatouille", "Ratatouille: The Adventure")],
              ]),
              ...entriesOn(today, now, [
                ["08:50", ride("peter-pan", "Peter Pan's Flight")],
                ["10:20", ride("buzz", "Buzz Lightyear Laser Blast")],
                ["14:30", ride("big-thunder", "Big Thunder Mountain")],
              ]),
            ],
            favouriteRideIds: familyFavourites,
          };
        },
      },
    ],
  },
];
