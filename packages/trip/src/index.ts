import { commitmentSchema, partyMemberSchema, preferencesSchema } from "@planner/planning-engine";
import { z } from "zod";

export const tripDatesSchema = z.object({ first: z.iso.date(), last: z.iso.date() });
export type TripDates = z.infer<typeof tripDatesSchema>;

const memberSchema = partyMemberSchema.extend({
  ageYears: z.number().int().nonnegative().nullable(),
});
export type Member = z.infer<typeof memberSchema>;

export const bookingSchema = commitmentSchema.extend({
  partySize: z.number().int().positive().nullable(),
});
export type Booking = z.infer<typeof bookingSchema>;

/** Null always means "not told", never "no". */
const staySchema = z.object({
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
  preferences: preferencesSchema.omit({ favouriteIds: true }),
});
export type Plan = z.infer<typeof planSchema>;
