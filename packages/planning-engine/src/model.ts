import { z } from "zod";

/**
 * Everything the planner is allowed to know. Missing knowledge is always explicit
 * ("unknown" or null) so it can never be mistaken for zero or for "fine".
 */
const instant = z.iso.datetime();
const minutes = z.number().int().nonnegative();
const id = z.string().min(1);

export const parkSchema = z.object({
  id,
  name: z.string(),
  /** Null when the park has not published hours. */
  hours: z.object({ opensAt: instant, closesAt: instant }).nullable(),
  /** Start of early access for hotel guests, if any. */
  earlyAccessFrom: instant.nullable(),
});
export type Park = z.infer<typeof parkSchema>;

export const areaSchema = z.object({ id, name: z.string(), parkId: id });
export type Area = z.infer<typeof areaSchema>;

export const activitySchema = z.object({
  /** Our own stable ID. Provider IDs are mapped to this at the integration boundary. */
  id,
  name: z.string(),
  areaId: id,
  /** null = not known. */
  durationMinutes: minutes.nullable(),
  exposure: z.enum(["indoor", "outdoor", "unknown"]),
  intensity: z.enum(["gentle", "thrill"]),
  /** null = confirmed no restriction. "unknown" = nobody has checked. */
  minHeightCm: z.union([z.number().positive(), z.null(), z.literal("unknown")]),
  /** Average queue over a year. null = not known. */
  usualWaitMinutes: minutes.nullable(),
});
export type Activity = z.infer<typeof activitySchema>;

export const conditionSchema = z.object({
  status: z.enum(["open", "closed", "down", "unknown"]),
  /** null = not known. Never zero by default. */
  waitMinutes: minutes.nullable(),
});
export type Condition = z.infer<typeof conditionSchema>;

/** Walking time between two place IDs (areas, activities or venues). Works both ways. */
export const travelLegSchema = z.object({ from: id, to: id, minutes });
export type TravelLeg = z.infer<typeof travelLegSchema>;

export const partyMemberSchema = z.object({
  id,
  kind: z.enum(["adult", "child"]),
  label: z.string(),
  /** null = we have not been told. Never inferred from age. Only checked for children. */
  heightCm: z.number().positive().nullable(),
});
export type PartyMember = z.infer<typeof partyMemberSchema>;

export const commitmentSchema = z.object({
  id,
  title: z.string(),
  kind: z.enum(["meal", "character-meal", "show", "fireworks", "character-meet", "premier-access"]),
  placeId: id,
  areaId: id,
  startsAt: instant,
  durationMinutes: minutes,
  /** How early the family wants to arrive. */
  arrivalBufferMinutes: minutes,
});
export type Commitment = z.infer<typeof commitmentSchema>;

export const preferencesSchema = z.object({
  favouriteIds: z.array(id),
  /** Hoped for on this trip, on any day. */
  wishedIds: z.array(id),
  /** Hoped for today, or missed on an earlier day. */
  wishedTodayIds: z.array(id),
  dislikedIds: z.array(id),
  /** Never suggest these, whatever the score. */
  excludedIds: z.array(id),
  maxWaitMinutes: minutes,
  tired: z.boolean(),
  avoidThrills: z.boolean(),
  avoidOutdoors: z.boolean(),
});
export type Preferences = z.infer<typeof preferencesSchema>;

/** What each person picks for themselves, for a planner answer that is about nobody in particular. */
export const noOwnPicks = {
  favouriteIds: [],
  wishedIds: [],
  wishedTodayIds: [],
} satisfies Partial<Preferences>;

export const weatherSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("known"),
    rain: z.object({ from: instant, until: instant }).nullable(),
    observedAt: instant,
  }),
  z.object({ status: z.literal("unknown") }),
]);
export type Weather = z.infer<typeof weatherSchema>;

/** A show, parade or fireworks that anyone in the park can watch. */
export const performanceSchema = z.object({
  id,
  name: z.string(),
  kind: z.enum(["show", "parade", "fireworks"]),
  /** null = not known. */
  parkId: id.nullable(),
  startsAt: instant,
  isLastToday: z.boolean(),
});
export type Performance = z.infer<typeof performanceSchema>;

/** Somewhere to eat that is open now. Nobody publishes how busy restaurants are. */
export const restaurantSchema = z.object({
  id,
  name: z.string(),
  parkId: id,
  /** null = not known. */
  areaId: id.nullable(),
  service: z.enum(["counter", "buffet", "table"]),
  closesAt: instant,
  /** The cheapest meal for one adult, in euros. null = not known. */
  adultPriceFrom: z.number().positive().nullable(),
});
export type Restaurant = z.infer<typeof restaurantSchema>;

export const mealSchema = z.enum(["lunch", "dinner"]);
export type Meal = z.infer<typeof mealSchema>;

export const snapshotSchema = z.object({
  now: instant,
  /** null = not told, such as someone browsing from home. No walk or finish time is promised. */
  currentAreaId: id.nullable(),
  /** Where they last did something. Only a hint for what is nearby, never a walking time. */
  lastAreaId: id.nullable(),
  parks: z.array(parkSchema),
  /** Parks the party can enter today. */
  ticketedParkIds: z.array(id),
  areas: z.array(areaSchema),
  activities: z.array(activitySchema),
  /** Null when no wait data has ever been received. */
  waitsObservedAt: instant.nullable(),
  conditions: z.record(id, conditionSchema),
  travel: z.array(travelLegSchema),
  party: z.array(partyMemberSchema),
  commitments: z.array(commitmentSchema),
  performances: z.array(performanceSchema),
  restaurants: z.array(restaurantSchema),
  /** When they ate without a booking today. */
  ateAt: z.array(instant),
  completedCommitmentIds: z.array(id),
  completedActivityIds: z.array(id),
  /** Rides, performances and meals they asked to pass over. */
  skippedActivityIds: z.array(id),
  weather: weatherSchema,
});
export type Snapshot = z.infer<typeof snapshotSchema>;
