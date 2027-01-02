import { planSchema } from "@planner/trip";
import { z } from "zod";
import { readStored } from "@/services/storage.ts";
import { isSame } from "@/shared/utils/same.ts";
import { type Clash, clashSchema, combine, visitOf } from "../utils/combine.ts";
import { newTrip, tripSchema } from "../utils/trip.ts";

export const LIBRARIES_KEY = "park-day-planner:saved-trips";

const savedTripSchema = z.object({
  id: z.uuid(),
  role: z.enum(["owner", "editor"]),
  trip: tripSchema,
  /** The plan as the server last had it. Null until it has been saved once. */
  base: planSchema.nullable(),
  revision: z.number().int().nonnegative(),
  clashes: z.array(clashSchema),
  /** Goes up when someone else's dates arrive, so an open form starts again from them. */
  datesReceived: z.number().int().nonnegative(),
});
export type SavedTrip = z.infer<typeof savedTripSchema>;

const librarySchema = z.object({
  owner: z.string(),
  /** Holds unsent changes of someone who used this device before, and is never shown. */
  isHidden: z.boolean(),
  openId: z.uuid().nullable(),
  trips: z.array(savedTripSchema),
});
export type Library = z.infer<typeof librarySchema>;

export const loadLibraries = (): Library[] =>
  readStored(LIBRARIES_KEY, z.array(librarySchema)) ?? [];

export function saveLibraries(libraries: Library[]): void {
  try {
    if (libraries.length > 0) localStorage.setItem(LIBRARIES_KEY, JSON.stringify(libraries));
    else localStorage.removeItem(LIBRARIES_KEY);
  } catch {
    return;
  }
}

export const serverTripSchema = z.object({
  id: z.uuid(),
  role: z.enum(["owner", "editor"]),
  plan: planSchema,
  revision: z.number().int().positive(),
});
export type ServerTrip = z.infer<typeof serverTripSchema>;

export const invitationSchema = z.object({
  id: z.uuid(),
  from: z.string(),
  dates: planSchema.shape.dates,
});
export type Invitation = z.infer<typeof invitationSchema>;

export const isUnsent = ({ base, trip }: SavedTrip): boolean => !isSame(base, trip.plan);

export const subjectOf = (clash: Clash) => (clash.about === "dates" ? "dates" : clash.id);

export const firstCopy = ({ id, role, plan, revision }: ServerTrip): SavedTrip => ({
  id,
  role,
  trip: { ...newTrip, stage: "own", plan },
  base: plan,
  revision,
  clashes: [],
  datesReceived: 0,
});

export function receive(saved: SavedTrip, server: ServerTrip): SavedTrip {
  if (server.revision <= saved.revision) return { ...saved, role: server.role };
  const mine = saved.trip.plan;
  const { plan, clashes } = combine(saved.base ?? server.plan, mine, server.plan);
  const subjects = new Set(clashes.map(subjectOf));
  const waiting = saved.clashes.filter((clash) => !subjects.has(subjectOf(clash)));
  return {
    ...saved,
    role: server.role,
    trip: { ...saved.trip, plan },
    base: server.plan,
    revision: server.revision,
    clashes: [...waiting, ...clashes],
    datesReceived: saved.datesReceived + (isSame(visitOf(plan), visitOf(mine)) ? 0 : 1),
  };
}

export function openNext(trips: SavedTrip[], today: string): string | null {
  const lastDay = ({ trip }: SavedTrip) => trip.plan.dates?.last ?? "";
  const byDate = trips.toSorted((a, b) => (lastDay(a) < lastDay(b) ? -1 : 1));
  return (byDate.find((saved) => lastDay(saved) >= today) ?? byDate.at(-1))?.id ?? null;
}
