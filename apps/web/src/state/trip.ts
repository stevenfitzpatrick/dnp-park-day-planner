import {
  addMinutes,
  type Commitment,
  type Condition,
  commitmentSchema,
  conditionSchema,
  formatParisTime,
  minutesBetween,
  type Preferences,
  parisDate,
  parisTimeToInstant,
  parisTimeToInstantOrNull,
  partyMemberSchema,
  preferencesSchema,
  type Snapshot,
} from "@planner/planning-engine";
import {
  at,
  SAMPLE_DATE,
  samplePreferences,
  sampleShows,
  sampleSnapshot,
} from "@planner/planning-engine/fixtures";
import { z } from "zod";

const tripDatesSchema = z.object({ first: z.iso.date(), last: z.iso.date() });
export type TripDates = z.infer<typeof tripDatesSchema>;

/** Ages help people tell children apart and plan later. They never stand in for a height. */
const memberSchema = partyMemberSchema.extend({
  ageYears: z.number().int().nonnegative().nullable(),
});
export type Member = z.infer<typeof memberSchema>;

const bookingSchema = commitmentSchema.extend({
  /** How many people the booking is for. Null when nobody has said. */
  partySize: z.number().int().positive().nullable(),
});
export type Booking = z.infer<typeof bookingSchema>;

/** Null always means "not told", never "no". */
const staySchema = z.object({
  hotelId: z.string().nullable(),
  extraMagicTime: z.boolean().nullable(),
  /** Where the meal plan covers breakfast. */
  breakfast: z.enum(["hotel", "parks", "none"]).nullable(),
  ticket: z.enum(["one-park", "both-parks"]).nullable(),
});
export type Stay = z.infer<typeof staySchema>;

/** What the family told us about their visit. Nothing in here comes from the demo day. */
const planSchema = z.object({
  /** Null until the family tells us. */
  dates: tripDatesSchema.nullable(),
  arrivesAt: z.iso.datetime().nullable(),
  leavesAt: z.iso.datetime().nullable(),
  stay: staySchema,
  /** The park chosen for a day, by calendar date. Only asked with a one-park ticket. */
  parkByDay: z.record(z.iso.date(), z.string()),
  party: z.array(memberSchema),
  bookings: z.array(bookingSchema),
  preferences: preferencesSchema,
});
export type Plan = z.infer<typeof planSchema>;

const activityEventSchema = z.object({
  type: z.enum(["done", "skipped", "booking-done", "break"]),
  /** Activity or commitment ID. Empty for a break. */
  subjectId: z.string(),
  label: z.string(),
  at: z.iso.datetime(),
  /** Where and when the family was before, so the event can be undone. */
  before: z.object({ now: z.iso.datetime(), currentAreaId: z.string() }),
});
export type ActivityEvent = z.infer<typeof activityEventSchema>;

/**
 * Everything the user can change. This can hold a real trip, so a new `version` needs a
 * migration from the old one.
 */
export const tripSchema = z.object({
  version: z.literal(2),
  /** "setup" until the first-visit questions are answered or skipped. */
  stage: z.enum(["setup", "sample", "own"]),
  plan: planSchema,
  /** The calendar day the demo is pretending it is. */
  day: z.iso.date(),
  now: z.iso.datetime(),
  currentAreaId: z.string(),
  conditions: z.record(z.string(), conditionSchema),
  waits: z.object({ available: z.boolean(), ageMinutes: z.number().int().nonnegative() }),
  weather: z.object({ available: z.boolean(), rainFrom: z.iso.datetime().nullable() }),
  events: z.array(activityEventSchema),
});
export type Trip = z.infer<typeof tripSchema>;

export const sampleTrip: Trip = {
  version: 2,
  stage: "sample",
  plan: {
    dates: { first: SAMPLE_DATE, last: SAMPLE_DATE },
    arrivesAt: null,
    leavesAt: null,
    stay: { hotelId: null, extraMagicTime: null, breakfast: null, ticket: "both-parks" },
    parkByDay: {},
    party: sampleSnapshot.party.map((person) => ({ ...person, ageYears: null })),
    bookings: sampleSnapshot.commitments.map((booking) => ({ ...booking, partySize: null })),
    preferences: samplePreferences,
  },
  day: SAMPLE_DATE,
  now: sampleSnapshot.now,
  currentAreaId: sampleSnapshot.currentAreaId,
  conditions: sampleSnapshot.conditions,
  waits: { available: true, ageMinutes: 1 },
  weather: { available: true, rainFrom: at("11:35") },
  events: [],
};

const member = (kind: Member["kind"], number: number): Member => ({
  id: `${kind}-${number}`,
  kind,
  label: `${kind === "adult" ? "Adult" : "Child"} ${number}`,
  heightCm: null,
  ageYears: null,
});

/** A first visit: nothing assumed except two adults, which the second question can change. */
export const newTrip: Trip = {
  ...sampleTrip,
  stage: "setup",
  plan: {
    dates: null,
    arrivesAt: null,
    leavesAt: null,
    stay: { hotelId: null, extraMagicTime: null, breakfast: null, ticket: null },
    parkByDay: {},
    party: [member("adult", 1), member("adult", 2)],
    bookings: [],
    preferences: { ...samplePreferences, tired: false },
  },
};

const RAIN_DURATION_MINUTES = 85;

const sameTimeOn = (day: string, instant: string) =>
  parisTimeToInstant(day, formatParisTime(instant));

/** The made-up show times, moved to the day being shown. */
export const showsOn = (day: string) =>
  sampleShows.map((show) => ({
    ...show,
    startTimes: show.startTimes.map((time) => sameTimeOn(day, time)),
  }));

/** With a one-park ticket either park is possible until the family picks one for the day. */
function parkIdsOn(plan: Plan, day: string): string[] {
  const chosen = plan.stay.ticket === "one-park" ? plan.parkByDay[day] : undefined;
  return chosen ? [chosen] : sampleSnapshot.ticketedParkIds;
}

const parksOn = (day: string): Snapshot["parks"] =>
  sampleSnapshot.parks.map((park) => ({
    ...park,
    hours: park.hours && {
      opensAt: sameTimeOn(day, park.hours.opensAt),
      closesAt: sameTimeOn(day, park.hours.closesAt),
    },
    earlyAccessFrom: park.earlyAccessFrom && sameTimeOn(day, park.earlyAccessFrom),
  }));

/** The only place app state becomes planner input. Every screen goes through here. */
export function toSnapshot(trip: Trip): Snapshot {
  const subjects = (type: ActivityEvent["type"]) =>
    trip.events.filter((e) => e.type === type).map((e) => e.subjectId);
  return {
    ...sampleSnapshot,
    now: trip.now,
    currentAreaId: trip.currentAreaId,
    parks: parksOn(trip.day).map((park) =>
      trip.plan.stay.extraMagicTime === false ? { ...park, earlyAccessFrom: null } : park,
    ),
    ticketedParkIds: parkIdsOn(trip.plan, trip.day),
    party: trip.plan.party,
    commitments: trip.plan.bookings.filter((b) => parisDate(b.startsAt) === trip.day),
    conditions: trip.conditions,
    waitsObservedAt: trip.waits.available ? addMinutes(trip.now, -trip.waits.ageMinutes) : null,
    weather: trip.weather.available
      ? {
          status: "known",
          rain: trip.weather.rainFrom
            ? {
                from: trip.weather.rainFrom,
                until: addMinutes(trip.weather.rainFrom, RAIN_DURATION_MINUTES),
              }
            : null,
          observedAt: addMinutes(trip.now, -5),
        }
      : { status: "unknown" },
    completedActivityIds: subjects("done"),
    skippedActivityIds: subjects("skipped"),
    completedCommitmentIds: subjects("booking-done"),
  };
}

export type TripAction =
  | { type: "reset" }
  | { type: "start-setup" }
  | { type: "finish-setup" }
  | { type: "use-sample" }
  | { type: "set-visit"; dates: TripDates; arrivesAt: string | null; leavesAt: string | null }
  | { type: "set-stay"; change: Partial<Stay> }
  | { type: "set-park"; day: string; parkId: string | null }
  | { type: "set-age"; memberId: string; ageYears: number | null }
  | { type: "set-day"; day: string }
  | { type: "set-party-size"; kind: Member["kind"]; count: number }
  | { type: "save-booking"; booking: Booking }
  | { type: "remove-booking"; id: string }
  | { type: "set-time"; time: string }
  | { type: "set-area"; areaId: string }
  | { type: "set-height"; memberId: string; heightCm: number | null }
  | { type: "set-preferences"; change: Partial<Preferences> }
  | { type: "set-booking-time"; id: string; time: string }
  | { type: "set-condition"; id: string; change: Partial<Condition> }
  | { type: "set-waits"; change: Partial<Trip["waits"]> }
  | { type: "set-weather"; available: boolean }
  | { type: "set-rain"; time: string | null }
  | { type: "complete-activity"; id: string; label: string; areaId: string; finishAt: string }
  | { type: "skip-activity"; id: string; label: string }
  | { type: "complete-booking"; booking: Commitment; arriveAt: string }
  | { type: "finish-break"; until: string }
  | { type: "undo" };

export function tripReducer(trip: Trip, action: TripAction): Trip {
  const { plan } = trip;
  const withPlan = (change: Partial<Plan>): Trip => ({ ...trip, plan: { ...plan, ...change } });
  const record = (
    type: ActivityEvent["type"],
    subjectId: string,
    label: string,
  ): ActivityEvent[] => [
    ...trip.events,
    {
      type,
      subjectId,
      label,
      at: trip.now,
      before: { now: trip.now, currentAreaId: trip.currentAreaId },
    },
  ];
  switch (action.type) {
    case "reset":
      return trip.stage === "own" ? startDay(trip, trip.day) : sampleTrip;
    case "start-setup":
      return newTrip;
    case "finish-setup":
      return plan.dates ? { ...trip, stage: "own" } : trip;
    case "use-sample":
      return sampleTrip;
    case "set-visit": {
      const { dates, arrivesAt, leavesAt } = action;
      const next = withPlan({ dates, arrivesAt, leavesAt });
      const inRange = trip.day >= dates.first && trip.day <= dates.last;
      return plan.dates && inRange && arrivesAt === plan.arrivesAt
        ? next
        : startDay(next, inRange ? trip.day : dates.first);
    }
    case "set-stay":
      return withPlan({ stay: { ...plan.stay, ...action.change } });
    case "set-park": {
      const { [action.day]: _, ...otherDays } = plan.parkByDay;
      const parkByDay = action.parkId ? { ...otherDays, [action.day]: action.parkId } : otherDays;
      return startDay(withPlan({ parkByDay }), action.day);
    }
    case "set-age":
      return withPlan({
        party: plan.party.map((m) =>
          m.id === action.memberId ? { ...m, ageYears: action.ageYears } : m,
        ),
      });
    case "set-day":
      return startDay(trip, action.day);
    case "set-party-size": {
      const group = plan.party.filter((m) => m.kind === action.kind);
      const others = plan.party.filter((m) => m.kind !== action.kind);
      const resized = Array.from(
        { length: action.count },
        (_, i) => group[i] ?? member(action.kind, i + 1),
      );
      return withPlan({
        party: action.kind === "adult" ? [...resized, ...others] : [...others, ...resized],
      });
    }
    case "save-booking":
      return withPlan({
        bookings: [
          ...plan.bookings.filter((b) => b.id !== action.booking.id),
          action.booking,
        ].toSorted((a, b) => minutesBetween(b.startsAt, a.startsAt)),
      });
    case "remove-booking":
      return withPlan({ bookings: plan.bookings.filter((b) => b.id !== action.id) });
    case "set-time":
      return withTime(action.time, trip, (now) => ({ ...trip, now }));
    case "set-area":
      return { ...trip, currentAreaId: action.areaId };
    case "set-height":
      return withPlan({
        party: plan.party.map((m) =>
          m.id === action.memberId ? { ...m, heightCm: action.heightCm } : m,
        ),
      });
    case "set-preferences":
      return withPlan({ preferences: { ...plan.preferences, ...action.change } });
    case "set-booking-time":
      return withTime(action.time, trip, (startsAt) =>
        withPlan({
          bookings: plan.bookings.map((b) => (b.id === action.id ? { ...b, startsAt } : b)),
        }),
      );
    case "set-condition": {
      const current = trip.conditions[action.id] ?? { status: "unknown", waitMinutes: null };
      return {
        ...trip,
        conditions: { ...trip.conditions, [action.id]: { ...current, ...action.change } },
      };
    }
    case "set-waits":
      return { ...trip, waits: { ...trip.waits, ...action.change } };
    case "set-weather":
      return { ...trip, weather: { ...trip.weather, available: action.available } };
    case "set-rain":
      return action.time === null
        ? { ...trip, weather: { ...trip.weather, rainFrom: null } }
        : withTime(action.time, trip, (rainFrom) => ({
            ...trip,
            weather: { ...trip.weather, rainFrom },
          }));
    case "complete-activity":
      return {
        ...trip,
        events: record("done", action.id, action.label),
        now: action.finishAt,
        currentAreaId: action.areaId,
      };
    case "skip-activity":
      return { ...trip, events: record("skipped", action.id, action.label) };
    case "complete-booking": {
      const { booking } = action;
      // Being late does not shorten the meal; being early does not start it sooner.
      const begins =
        minutesBetween(booking.startsAt, action.arriveAt) > 0 ? action.arriveAt : booking.startsAt;
      return {
        ...trip,
        events: record("booking-done", booking.id, booking.title),
        now: addMinutes(begins, booking.durationMinutes),
        currentAreaId: booking.areaId,
      };
    }
    case "finish-break":
      return { ...trip, events: record("break", "", "Break"), now: action.until };
    case "undo": {
      const last = trip.events.at(-1);
      return last ? { ...trip, ...last.before, events: trip.events.slice(0, -1) } : trip;
    }
  }
}

/** Starts at opening, or on arrival if later, inside a park the family can enter. */
function startDay(trip: Trip, day: string): Trip {
  const isOurs = (parkId: string) => parkIdsOn(trip.plan, day).includes(parkId);
  const opensAt = parksOn(day).find((park) => isOurs(park.id))?.hours?.opensAt;
  const area = sampleSnapshot.areas.find((a) => isOurs(a.parkId));
  const { conditions, waits, weather } = sampleTrip;
  const { arrivesAt } = trip.plan;
  const opening = opensAt ?? sameTimeOn(day, sampleTrip.now);
  const arrivesLater =
    arrivesAt !== null && parisDate(arrivesAt) === day && minutesBetween(opening, arrivesAt) > 0;
  return {
    ...trip,
    day,
    now: arrivesLater ? arrivesAt : opening,
    currentAreaId: area?.id ?? sampleTrip.currentAreaId,
    conditions,
    waits,
    weather: { ...weather, rainFrom: weather.rainFrom && sameTimeOn(day, weather.rainFrom) },
    events: [],
  };
}

/** Half-typed times, and times the clocks skip, are ignored rather than stored. */
function withTime(time: string, trip: Trip, update: (instant: string) => Trip): Trip {
  const instant = parisTimeToInstantOrNull(trip.day, time);
  return instant ? update(instant) : trip;
}
