import { bookingSchema, type Plan, planSchema, tripDatesSchema } from "@planner/trip";
import { z } from "zod";
import { isSame } from "@/shared/utils/same.ts";

export const clashSchema = z.discriminatedUnion("about", [
  z.object({
    about: z.literal("dates"),
    mine: z.object({
      dates: tripDatesSchema.nullable(),
      arrivesAt: z.iso.datetime().nullable(),
      leavesAt: z.iso.datetime().nullable(),
    }),
  }),
  z.object({
    about: z.literal("booking"),
    id: z.string(),
    mine: bookingSchema.nullable(),
  }),
]);
/** Something two people changed differently. The plan holds theirs until someone chooses. */
export type Clash = z.infer<typeof clashSchema>;

const mineIfChanged = <T>(base: T, mine: T, theirs: T): T => (isSame(mine, base) ? theirs : mine);

const isClash = (base: unknown, mine: unknown, theirs: unknown) =>
  !isSame(mine, base) && !isSame(theirs, base) && !isSame(mine, theirs);

type Pieces<T> = Record<string, T>;

function combinePieces<T>(base: Pieces<T>, mine: Pieces<T>, theirs: Pieces<T>): Pieces<T> {
  const combined: Pieces<T> = {};
  for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const value = mineIfChanged(base[key], mine[key], theirs[key]);
    if (value !== undefined) combined[key] = value;
  }
  return combined;
}

const byId = <T extends { id: string }>(items: T[]): Pieces<T> =>
  Object.fromEntries(items.map((item) => [item.id, item]));

const visitOf = ({ dates, arrivesAt, leavesAt }: Plan) => ({ dates, arrivesAt, leavesAt });

export function combine(base: Plan, mine: Plan, theirs: Plan): { plan: Plan; clashes: Clash[] } {
  const clashes: Clash[] = [];
  const visits = [base, mine, theirs].map(visitOf);
  const datesClash = isClash(...three(visits));
  if (datesClash) clashes.push({ about: "dates", mine: visitOf(mine) });

  const [baseBookings, myBookings, theirBookings] = three(
    [base, mine, theirs].map(({ bookings }) => byId(bookings)),
  );
  const bookings = combinePieces(baseBookings, myBookings, theirBookings);
  for (const id of new Set([...Object.keys(myBookings), ...Object.keys(theirBookings)])) {
    const theirsNow = theirBookings[id];
    if (!isClash(baseBookings[id], myBookings[id], theirsNow)) continue;
    clashes.push({ about: "booking", id, mine: myBookings[id] ?? null });
    if (theirsNow) bookings[id] = theirsNow;
    else delete bookings[id];
  }

  const party = Object.values(
    combinePieces(byId(base.party), byId(mine.party), byId(theirs.party)),
  );
  const plan = planSchema.parse({
    ...(datesClash ? visitOf(theirs) : mineIfChanged(...three(visits))),
    stay: combinePieces<unknown>(base.stay, mine.stay, theirs.stay),
    parkByDay: combinePieces(base.parkByDay, mine.parkByDay, theirs.parkByDay),
    party: ["adult", "child"].flatMap((kind) => party.filter((person) => person.kind === kind)),
    bookings: Object.values(bookings).toSorted(
      (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
    ),
    preferences: combinePieces<unknown>(base.preferences, mine.preferences, theirs.preferences),
  });
  return { plan, clashes };
}

function three<T>([a, b, c]: T[]): [T, T, T] {
  if (a === undefined || b === undefined || c === undefined) throw new Error("Expected three");
  return [a, b, c];
}
