import { type Instant, parisDate } from "@planner/planning-engine";
import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "@/services/live-store.ts";
import { MAIN_STREET_VEHICLES_ID, notRideIds, parkByFeedId } from "./catalog/ride-feed.ts";
import { rideName } from "./queues.ts";
import { type OpenPeriod, parseRideHours } from "./ride-hours.ts";

const API = "https://api.themeparks.wiki/v1/entity";
const RESORT = `${API}/e8d0207f-da8a-4048-bec8-117aa946b2c2`;
const KEY = "park-day-planner:early-ride-hours";

export type EarlyRide = { id: string; name: string; opensAt: Instant };
type RideSchedule = { id: string; name: string; parkId: string; periods: OpenPeriod[] };
type KnownHours = {
  status: "known";
  rides: RideSchedule[];
  missingNames: string[];
  measuredAt: number;
};
export type EarlyRideHours = Live<KnownHours>;

const childrenSchema = z.object({
  children: z.array(
    z.looseObject({
      id: z.string(),
      name: z.string().min(1),
      entityType: z.string(),
      parentId: z.string().nullish(),
    }),
  ),
});
const instant = z.iso.datetime();
const periodsSchema = z.array(z.object({ opensAt: instant, closesAt: instant }));
const answersSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    parkId: z.string(),
    periods: periodsSchema.nullable(),
  }),
);
const savedSchema = z.object({ day: z.string(), periods: z.record(z.string(), periodsSchema) });

export const isEarlyRide = (id: string) => !notRideIds.has(id) && id !== MAIN_STREET_VEHICLES_ID;

function savedFor(day: string): Map<string, OpenPeriod[]> {
  try {
    const saved = savedSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return new Map(saved.data?.day === day ? Object.entries(saved.data.periods) : []);
  } catch {
    return new Map();
  }
}

function save(day: string, periods: Record<string, OpenPeriod[]>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ day, periods }));
  } catch {
    return;
  }
}

export async function askForEarlyRideHours(ask: (url: string) => Promise<unknown>, now: number) {
  const { children } = childrenSchema.parse(await ask(`${RESORT}/children`));
  const today = parisDate(new Date(now).toISOString());
  const saved = savedFor(today);
  const askForPeriods = async (id: string) => {
    const schedule = await ask(`${API}/${encodeURIComponent(id)}/schedule`).catch(() => null);
    const hours = parseRideHours(schedule, now);
    return hours.status === "known"
      ? hours.periods.filter(({ opensAt }) => parisDate(opensAt) === today)
      : null;
  };
  const rides = children.flatMap(({ id, name, entityType, parentId }) => {
    const park = parkByFeedId.get(parentId ?? "");
    return entityType === "ATTRACTION" && park && isEarlyRide(id)
      ? [{ id, name: rideName(id, name), parkId: park.id }]
      : [];
  });
  const answers = await Promise.all(
    rides.map(async (ride) => ({
      ...ride,
      periods: saved.get(ride.id) ?? (await askForPeriods(ride.id)),
    })),
  );
  save(
    today,
    Object.fromEntries(answers.flatMap(({ id, periods }) => (periods ? [[id, periods]] : []))),
  );
  return answers;
}

export function parseEarlyRideHours(body: unknown, now: number): KnownHours | Unknown {
  const answers = answersSchema.safeParse(body);
  if (!answers.success) return UNKNOWN;
  const rides = answers.data.flatMap(({ periods, ...ride }) =>
    periods ? [{ ...ride, periods }] : [],
  );
  if (rides.length === 0) return UNKNOWN;
  return {
    status: "known",
    rides,
    missingNames: answers.data.filter(({ periods }) => !periods).map(({ name }) => name),
    measuredAt: now,
  };
}

export const earlyRideHours = createLiveStore({
  url: (ask) => askForEarlyRideHours(ask, Date.now()),
  refreshEveryMinutes: 60,
  keepForMinutes: 12 * 60,
  parse: parseEarlyRideHours,
});
