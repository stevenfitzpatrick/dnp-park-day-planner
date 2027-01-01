import { daysBetween } from "@planner/planning-engine";
import { z } from "zod";
import {
  bookingSchema,
  LONGEST_TRIP_DAYS,
  memberSchema,
  planSchema,
  staySchema,
  tripDatesSchema,
} from "./index.ts";

const shortText = z.string().max(200);
const shortId = shortText.min(1);
const minutesInADay = z.number().int().nonnegative().max(1440);
const fewIds = z.array(shortId).max(500);

/**
 * What the server accepts when a plan is saved: nothing bigger than a real trip. Plans already
 * saved are read with `planSchema`, so a tighter limit here can never make one unreadable.
 */
export const planToSaveSchema = planSchema.extend({
  dates: tripDatesSchema
    .refine(({ first, last }) => {
      const nights = daysBetween(first, last);
      return nights >= 0 && nights < LONGEST_TRIP_DAYS;
    })
    .nullable(),
  stay: staySchema.extend({ hotelId: shortText.nullable() }),
  parkByDay: planSchema.shape.parkByDay
    .refine((parks) => Object.keys(parks).length <= 400)
    .refine((parks) => Object.values(parks).every((park) => park.length <= 200)),
  party: z
    .array(
      memberSchema.extend({
        id: shortId,
        label: shortText,
        heightCm: z.number().positive().max(300).nullable(),
        ageYears: z.number().int().nonnegative().max(150).nullable(),
      }),
    )
    .max(20),
  bookings: z
    .array(
      bookingSchema.extend({
        id: shortId,
        title: shortText,
        placeId: shortId,
        areaId: shortId,
        durationMinutes: minutesInADay,
        arrivalBufferMinutes: minutesInADay,
        partySize: z.number().int().positive().max(100).nullable(),
      }),
    )
    .max(200),
  preferences: planSchema.shape.preferences.extend({
    dislikedIds: fewIds,
    excludedIds: fewIds,
    maxWaitMinutes: minutesInADay,
  }),
});
