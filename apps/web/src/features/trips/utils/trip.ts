import {
  addMinutes,
  type Commitment,
  type Condition,
  conditionSchema,
  formatParisTime,
  type Instant,
  listDays,
  minutesBetween,
  noOwnPicks,
  parisDate,
  parisTimeToInstant,
  parisTimeToInstantOrNull,
  type Recommendation,
  recommend,
  type Snapshot,
} from "@planner/planning-engine";
import {
  at,
  SAMPLE_DATE,
  samplePreferences,
  sampleSnapshot,
} from "@planner/planning-engine/fixtures";
import {
  type Booking,
  type Member,
  type Plan,
  planSchema,
  type Stay,
  type TripDates,
} from "@planner/trip";
import { z } from "zod";

export type { Booking, Member, Plan, Stay, TripDates };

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
  stage: z.enum(["setup", "own"]),
  plan: planSchema,
  day: z.iso.date(),
  now: z.iso.datetime(),
  currentAreaId: z.string(),
  conditions: z.record(z.string(), conditionSchema),
  waits: z.object({ available: z.boolean(), ageMinutes: z.number().int().nonnegative() }),
  weather: z.object({ available: z.boolean(), rainFrom: z.iso.datetime().nullable() }),
  events: z.array(activityEventSchema),
});
export type Trip = z.infer<typeof tripSchema>;

const {
  favouriteIds: _favourites,
  wishedIds: _wished,
  wishedTodayIds: _wishedToday,
  ...planPreferences
} = samplePreferences;

export const sampleTrip: Trip = {
  version: 2,
  stage: "own",
  plan: {
    dates: { first: SAMPLE_DATE, last: SAMPLE_DATE },
    arrivesAt: null,
    leavesAt: null,
    stay: { hotelId: null, extraMagicTime: null, breakfast: null, ticket: "both-parks" },
    parkByDay: {},
    party: sampleSnapshot.party.map((person) => ({ ...person, ageYears: null })),
    bookings: sampleSnapshot.commitments.map((booking) => ({ ...booking, partySize: null })),
    preferences: planPreferences,
  },
  day: SAMPLE_DATE,
  now: sampleSnapshot.now,
  currentAreaId: "fantasyland",
  conditions: sampleSnapshot.conditions,
  waits: { available: true, ageMinutes: 1 },
  weather: { available: true, rainFrom: at("11:35") },
  events: [],
};

function resize(group: Member[], kind: Member["kind"], count: number): Member[] {
  const resized = group.slice(0, count);
  for (let number = 1; resized.length < count; number++) {
    const added = member(kind, number);
    if (!group.some(({ id }) => id === added.id)) resized.push(added);
  }
  return resized.toSorted((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
}

const member = (kind: Member["kind"], number: number): Member => ({
  id: `${kind}-${number}`,
  kind,
  label: `${kind === "adult" ? "Adult" : "Child"} ${number}`,
  heightCm: null,
  ageYears: null,
});

/** A day trip has one date and no hotel stay. Anyone sleeping over has a later day to leave. */
export const isDayTrip = ({ dates }: Pick<Plan, "dates">): boolean =>
  dates !== null && dates.first === dates.last;

export const noTimes = { arrivesAt: null, leavesAt: null };

export const outsideTripWords = (plan: Pick<Plan, "dates">): string =>
  isDayTrip(plan) ? "Not your trip date" : "Outside your trip dates";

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
    preferences: { ...planPreferences, tired: false },
  },
};

const RAIN_DURATION_MINUTES = 85;

const sameTimeOn = (day: string, instant: string) =>
  parisTimeToInstant(day, formatParisTime(instant));

export const bookingsOn = (trip: Trip, day: string): Booking[] =>
  trip.plan.bookings.filter(({ startsAt }) => parisDate(startsAt) === day);

/** Everyone on the trip goes to a table booking. Other bookings hold their own number. */
export const bookingPartySize = (plan: Plan, booking: Booking): number | null =>
  booking.kind === "meal" ? plan.party.length : booking.partySize;

/** The day a new booking starts on: today during the trip, otherwise the first day of the trip. */
export function newBookingDay({ day, plan: { dates } }: Trip): string {
  if (!dates) return day;
  return day >= dates.first && day <= dates.last ? day : dates.first;
}

/** The days of a trip that hasn't started. Anything picked before then is most likely for one of them. */
export const daysStillAhead = ({ stage, plan: { dates } }: Trip, today: string): string[] =>
  stage === "own" && dates && dates.first > today ? listDays(dates.first, dates.last) : [];

export function parkIdsOn(plan: Plan, day: string): string[] {
  const chosen = plan.parkByDay[day];
  return chosen ? [chosen] : sampleSnapshot.ticketedParkIds;
}

/** The parks the family is going to. Empty until someone has picked. */
export function parksPicked({ dates, stay, parkByDay }: Plan): string[] {
  if (stay.ticket === "both-parks") return sampleSnapshot.ticketedParkIds;
  if (stay.ticket !== "one-park" || !dates) return [];
  const chosen = new Set(listDays(dates.first, dates.last).flatMap((day) => parkByDay[day] ?? []));
  return sampleSnapshot.ticketedParkIds.filter((id) => chosen.has(id));
}

const everyDay = ({ first, last }: TripDates, parkId: string): Plan["parkByDay"] =>
  Object.fromEntries(listDays(first, last).map((day) => [day, parkId]));

function withParksPicked(plan: Plan, dates: TripDates, parkIds: string[]): Plan {
  const [only, ...more] = parkIds;
  const ticket = !only ? null : more.length > 0 ? "both-parks" : "one-park";
  return {
    ...plan,
    stay: { ...plan.stay, ticket },
    parkByDay: only && ticket === "one-park" ? everyDay(dates, only) : {},
  };
}

function parkByDayAfterMove(plan: Plan, dates: TripDates): Plan["parkByDay"] {
  if (plan.dates?.first === dates.first && plan.dates.last === dates.last) return plan.parkByDay;
  if (plan.stay.ticket === "both-parks" && isDayTrip({ dates })) return {};
  const [only, ...more] = parksPicked(plan);
  return plan.stay.ticket === "one-park" && only && more.length === 0
    ? everyDay(dates, only)
    : plan.parkByDay;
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

/** The only place a trip becomes planner input. For live data, see `whats-next.ts`. */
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

/** The next booking by the real clock, which can differ from the day and time being planned. */
export function nextBookingToday(trip: Trip, now: Instant): Recommendation["nextBooking"] {
  if (trip.stage !== "own") return null;
  const today = toSnapshot({ ...trip, day: parisDate(now), now });
  return recommend(today, { ...trip.plan.preferences, ...noOwnPicks }).nextBooking;
}

export type TripAction =
  | { type: "reset" }
  | { type: "remove-trip" }
  | { type: "finish-setup" }
  | { type: "set-visit"; dates: TripDates; arrivesAt: string | null; leavesAt: string | null }
  | { type: "clear-visit" }
  | { type: "set-stay"; change: Partial<Stay> }
  | { type: "set-parks"; parkIds: string[] }
  | { type: "set-park"; day: string; parkId: string | null }
  | { type: "set-age"; memberId: string; ageYears: number | null }
  | { type: "set-party-size"; kind: Member["kind"]; count: number }
  | { type: "save-booking"; booking: Booking }
  | { type: "remove-booking"; id: string }
  | { type: "set-time"; time: string }
  | { type: "set-area"; areaId: string }
  | { type: "set-height"; memberId: string; heightCm: number | null }
  | { type: "set-preferences"; change: Partial<Plan["preferences"]> }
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
      return startDay(trip, trip.day);
    case "remove-trip":
      return newTrip;
    case "finish-setup":
      return plan.dates ? startDay({ ...trip, stage: "own" }, trip.day) : trip;
    case "set-visit": {
      const { dates, arrivesAt, leavesAt } = action;
      const parkByDay = parkByDayAfterMove(plan, dates);
      const next = withPlan({ dates, arrivesAt, leavesAt, parkByDay });
      return arrivesAt === plan.arrivesAt && parkByDay === plan.parkByDay
        ? next
        : startDay(next, trip.day);
    }
    case "clear-visit":
      return withPlan({ dates: null, arrivesAt: null, leavesAt: null });
    case "set-stay":
      return withPlan({ stay: { ...plan.stay, ...action.change } });
    case "set-parks":
      return plan.dates
        ? startDay({ ...trip, plan: withParksPicked(plan, plan.dates, action.parkIds) }, trip.day)
        : trip;
    case "set-park": {
      const { [action.day]: _, ...otherDays } = plan.parkByDay;
      const parkByDay = action.parkId ? { ...otherDays, [action.day]: action.parkId } : otherDays;
      const next = withPlan({ parkByDay });
      return action.day === trip.day ? startDay(next, trip.day) : next;
    }
    case "set-age":
      return withPlan({
        party: plan.party.map((m) =>
          m.id === action.memberId ? { ...m, ageYears: action.ageYears } : m,
        ),
      });
    case "set-party-size": {
      const group = plan.party.filter((m) => m.kind === action.kind);
      const others = plan.party.filter((m) => m.kind !== action.kind);
      const resized = resize(group, action.kind, action.count);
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

export const onToday = (trip: Trip, today: string): Trip =>
  trip.stage === "own" && trip.day !== today ? startDay(trip, today) : trip;

function startDay(trip: Trip, day: string): Trip {
  const isOurs = (parkId: string) => parkIdsOn(trip.plan, day).includes(parkId);
  const opensAt = parksOn(day).find((park) => isOurs(park.id))?.hours?.opensAt;
  const area = sampleSnapshot.areas.find((a) => isOurs(a.parkId));
  const { conditions, waits, weather } = sampleTrip;
  const { arrivesAt } = isDayTrip(trip.plan) ? noTimes : trip.plan;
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
