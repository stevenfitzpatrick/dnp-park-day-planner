import { commitmentSchema, partyMemberSchema, preferencesSchema } from "@planner/planning-engine";
import { z } from "zod";

export const tripDatesSchema = z.object({ first: z.iso.date(), last: z.iso.date() });
export type TripDates = z.infer<typeof tripDatesSchema>;

export const memberSchema = partyMemberSchema.extend({
  ageYears: z.number().int().nonnegative().nullable(),
});
export type Member = z.infer<typeof memberSchema>;

export const bookingSchema = commitmentSchema.extend({
  partySize: z.number().int().positive().nullable(),
});
export type Booking = z.infer<typeof bookingSchema>;

/** Null always means "not told", never "no". */
export const staySchema = z.object({
  hotelId: z.string().nullable(),
  extraMagicTime: z.boolean().nullable(),
  breakfast: z.enum(["hotel", "parks", "none"]).nullable(),
  ticket: z.enum(["one-park", "both-parks"]).nullable(),
});
export type Stay = z.infer<typeof staySchema>;

export const PLAN_VERSION = 2;

export const planSchema = z.object({
  dates: tripDatesSchema.nullable(),
  arrivesAt: z.iso.datetime().nullable(),
  leavesAt: z.iso.datetime().nullable(),
  stay: staySchema,
  parkByDay: z.record(z.iso.date(), z.string()),
  party: z.array(memberSchema),
  bookings: z.array(bookingSchema),
  preferences: preferencesSchema.omit({
    favouriteIds: true,
    wishedIds: true,
    wishedTodayIds: true,
  }),
});
export type Plan = z.infer<typeof planSchema>;

export const LONGEST_TRIP_DAYS = 30;

/** Something someone did, or plans to do, on one day. It belongs to a person, not a trip. */
export const dayEntrySchema = z.object({
  id: z.uuid(),
  day: z.iso.date(),
  at: z.iso.datetime().nullable(),
  kind: z.enum(["ride", "meal", "show", "other"]),
  status: z.enum(["done", "planned"]),
  /** The live feed's id or our own name for the place. Null for something typed in. */
  placeId: z.string().min(1).max(120).nullable(),
  name: z.string().min(1).max(120),
  /** How it got there. Null for entries from before this was kept. */
  source: z.enum(["suggestion", "manual", "stardust"]).nullable().default(null),
});
export type DayEntry = z.infer<typeof dayEntrySchema>;

/** A ride someone hopes to get to on one trip. Like a day entry, it belongs to the person. */
export const wishSchema = z.object({
  tripId: z.uuid(),
  /** The live feed's ride id. */
  rideId: z.string().min(1).max(120),
  name: z.string().min(1).max(120),
  /** Null means any day of the trip. */
  day: z.iso.date().nullable(),
});
export type Wish = z.infer<typeof wishSchema>;

/** What someone said about their day that isn't an entry in it. Theirs alone, like a day entry. */
export const dayMarkSchema = z.object({
  day: z.iso.date(),
  kind: z.enum(["next-stop", "finished-booking"]),
  /** The day entry they said "Let's go" to, or the booking they ticked off early. */
  ref: z.string().min(1).max(120),
});
export type DayMark = z.infer<typeof dayMarkSchema>;
