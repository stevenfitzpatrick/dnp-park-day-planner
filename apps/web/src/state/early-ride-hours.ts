import type { Instant } from "@planner/planning-engine";
import { z } from "zod";
import { MAIN_STREET_VEHICLES_ID, notRideIds, parkByFeedId } from "../data/ride-feed.ts";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "./live-store.ts";
import { tidyName } from "./queues.ts";
import { type OpenPeriod, parseRideHours } from "./ride-hours.ts";

const API = "https://api.themeparks.wiki/v1/entity";
const RESORT = `${API}/e8d0207f-da8a-4048-bec8-117aa946b2c2`;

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
const answersSchema = z.array(
  z.object({ id: z.string(), name: z.string(), parkId: z.string(), schedule: z.unknown() }),
);

export const isEarlyRide = (id: string) => !notRideIds.has(id) && id !== MAIN_STREET_VEHICLES_ID;

export async function askForEarlyRideHours(ask: (url: string) => Promise<unknown>) {
  const { children } = childrenSchema.parse(await ask(`${RESORT}/children`));
  const rides = children.flatMap(({ id, name, entityType, parentId }) => {
    const park = parkByFeedId.get(parentId ?? "");
    return entityType === "ATTRACTION" && park && isEarlyRide(id)
      ? [{ id, name: tidyName(name), parkId: park.id }]
      : [];
  });
  return Promise.all(
    rides.map(async (ride) => ({
      ...ride,
      schedule: await ask(`${API}/${encodeURIComponent(ride.id)}/schedule`).catch(() => null),
    })),
  );
}

export function parseEarlyRideHours(body: unknown, now: number): KnownHours | Unknown {
  const answers = answersSchema.safeParse(body);
  if (!answers.success) return UNKNOWN;
  const read = answers.data.map(({ schedule, ...ride }) => ({
    ride,
    hours: parseRideHours(schedule, now),
  }));
  const rides = read.flatMap(({ ride, hours }) =>
    hours.status === "known" ? [{ ...ride, periods: hours.periods }] : [],
  );
  if (rides.length === 0) return UNKNOWN;
  return {
    status: "known",
    rides,
    missingNames: read.filter(({ hours }) => hours.status !== "known").map(({ ride }) => ride.name),
    measuredAt: now,
  };
}

export const earlyRideHours = createLiveStore({
  url: askForEarlyRideHours,
  refreshEveryMinutes: 60,
  keepForMinutes: 12 * 60,
  parse: parseEarlyRideHours,
});
