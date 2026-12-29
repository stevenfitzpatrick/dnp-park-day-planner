import {
  addMinutes,
  type Commitment,
  type Condition,
  commitmentSchema,
  conditionSchema,
  minutesBetween,
  type Preferences,
  parisTimeToInstant,
  partyMemberSchema,
  preferencesSchema,
  type Snapshot,
} from "@planner/planning-engine";
import {
  at,
  SAMPLE_DATE,
  samplePreferences,
  sampleSnapshot,
} from "@planner/planning-engine/fixtures";
import { z } from "zod";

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

/** Everything the user can change. Bump `version` when the shape changes. */
export const tripSchema = z.object({
  version: z.literal(1),
  now: z.iso.datetime(),
  currentAreaId: z.string(),
  party: z.array(partyMemberSchema),
  preferences: preferencesSchema,
  commitments: z.array(commitmentSchema),
  conditions: z.record(z.string(), conditionSchema),
  waits: z.object({ available: z.boolean(), ageMinutes: z.number().int().nonnegative() }),
  weather: z.object({ available: z.boolean(), rainFrom: z.iso.datetime().nullable() }),
  events: z.array(activityEventSchema),
});
export type Trip = z.infer<typeof tripSchema>;

export const sampleTrip: Trip = {
  version: 1,
  now: sampleSnapshot.now,
  currentAreaId: sampleSnapshot.currentAreaId,
  party: sampleSnapshot.party,
  preferences: samplePreferences,
  commitments: sampleSnapshot.commitments,
  conditions: sampleSnapshot.conditions,
  waits: { available: true, ageMinutes: 1 },
  weather: { available: true, rainFrom: at("11:35") },
  events: [],
};

const RAIN_DURATION_MINUTES = 85;

/** The only place app state becomes planner input. Both screens go through here. */
export function toSnapshot(trip: Trip): Snapshot {
  const subjects = (type: ActivityEvent["type"]) =>
    trip.events.filter((e) => e.type === type).map((e) => e.subjectId);
  return {
    ...sampleSnapshot,
    now: trip.now,
    currentAreaId: trip.currentAreaId,
    party: trip.party,
    commitments: trip.commitments,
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
      return sampleTrip;
    case "set-time":
      return withTime(action.time, trip, (now) => ({ ...trip, now }));
    case "set-area":
      return { ...trip, currentAreaId: action.areaId };
    case "set-height":
      return {
        ...trip,
        party: trip.party.map((m) =>
          m.id === action.memberId ? { ...m, heightCm: action.heightCm } : m,
        ),
      };
    case "set-preferences":
      return { ...trip, preferences: { ...trip.preferences, ...action.change } };
    case "set-booking-time":
      return withTime(action.time, trip, (startsAt) => ({
        ...trip,
        commitments: trip.commitments.map((c) => (c.id === action.id ? { ...c, startsAt } : c)),
      }));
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

/** Half-typed times are ignored rather than stored. */
function withTime(time: string, trip: Trip, update: (instant: string) => Trip): Trip {
  return /^\d{2}:\d{2}$/.test(time) ? update(parisTimeToInstant(SAMPLE_DATE, time)) : trip;
}
