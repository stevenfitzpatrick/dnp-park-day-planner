import { type Plan, planSchema } from "@planner/trip";
import { z } from "zod";
import { isSame } from "@/shared/utils/same.ts";
import { type Clash, clashSchema, combine } from "../utils/combine.ts";
import { newTrip, tripSchema } from "../utils/trip.ts";

const KEY = "park-day-planner:saved-trips";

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

export const LIBRARIES_KEY = KEY;

export function loadLibraries(): Library[] {
  try {
    const parsed = z
      .array(librarySchema)
      .safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export function saveLibraries(libraries: Library[]): void {
  try {
    if (libraries.length > 0) localStorage.setItem(KEY, JSON.stringify(libraries));
    else localStorage.removeItem(KEY);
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

const visit = ({ dates, arrivesAt, leavesAt }: Plan) => ({ dates, arrivesAt, leavesAt });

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
    datesReceived: saved.datesReceived + (isSame(visit(plan), visit(mine)) ? 0 : 1),
  };
}

export function openNext(trips: SavedTrip[], today: string): string | null {
  const lastDay = ({ trip }: SavedTrip) => trip.plan.dates?.last ?? "";
  const byDate = trips.toSorted((a, b) => (lastDay(a) < lastDay(b) ? -1 : 1));
  return (byDate.find((saved) => lastDay(saved) >= today) ?? byDate.at(-1))?.id ?? null;
}
