import type { Condition } from "@planner/planning-engine";
import { z } from "zod";
import { rideNames } from "../data/ride-facts.ts";
import { feedIdByRide, notRideIds, parkByFeedId } from "../data/ride-feed.ts";
import type { ResortLive } from "./resort-live.ts";

export type QueueStatus = Condition["status"] | "refurbishment";
export type PremierAccessSale = "available" | "full" | "finished";
export type Queue = {
  id: string;
  name: string;
  parkId: string | null;
  status: QueueStatus;
  waitMinutes: number | null;
  premierAccess: PremierAccessSale | null;
  singleRider: { waitMinutes: number | null } | null;
};
export type QueueReport = { rides: Queue[]; lastChangeAt: number | null };
type Ride = { id: string; name: string; parkId: string | null };

const MINUTE = 60_000;
const WAITS_EXPIRE_AFTER = 20 * MINUTE;
const FEED_STUCK_AFTER = 60 * MINUTE;

const statuses = new Map<string, QueueStatus>([
  ["OPERATING", "open"],
  ["DOWN", "down"],
  ["CLOSED", "closed"],
  ["REFURBISHMENT", "refurbishment"],
]);

const premierAccessSales = new Map<string, PremierAccessSale>([
  ["AVAILABLE", "available"],
  ["TEMP_FULL", "full"],
  ["FINISHED", "finished"],
]);

const waitSchema = z.object({ waitTime: z.number().int().nonnegative().nullish().catch(null) });

const attractionSchema = z.object({
  entityType: z.literal("ATTRACTION"),
  id: z.string().min(1),
  name: z.string().min(1),
  parkId: z.string().nullish().catch(null),
  status: z.string().nullish().catch(null),
  queue: z
    .object({
      STANDBY: z.object({ waitTime: z.number().int().nonnegative() }).nullish().catch(null),
      SINGLE_RIDER: waitSchema.nullish().catch(null),
      PAID_RETURN_TIME: z.object({ state: z.string() }).nullish().catch(null),
    })
    .nullish()
    .catch(null),
  lastUpdated: z.iso.datetime({ offset: true }).nullish().catch(null),
});

export const tidyName = (name: string) =>
  name
    .replace(/[®™*]/g, "")
    .replace(/, presented by .+$/i, "")
    .trim();

export function readQueues(liveData: unknown[]): QueueReport {
  const attractions = liveData
    .map((entry) => attractionSchema.safeParse(entry))
    .flatMap(({ data }) => (data ? [data] : []));
  const changes = attractions.flatMap(({ lastUpdated }) =>
    lastUpdated ? [Date.parse(lastUpdated)] : [],
  );
  return {
    lastChangeAt: changes.length > 0 ? Math.max(...changes) : null,
    rides: attractions
      .filter(({ id }) => !notRideIds.has(id))
      .map(({ id, name, parkId, status, queue }) => {
        const known = statuses.get(status ?? "") ?? "unknown";
        return {
          id,
          name: tidyName(name),
          parkId: parkByFeedId.get(parkId ?? "")?.id ?? null,
          status: known,
          waitMinutes: known === "open" ? (queue?.STANDBY?.waitTime ?? null) : null,
          premierAccess: premierAccessSales.get(queue?.PAID_RETURN_TIME?.state ?? "") ?? null,
          singleRider: queue?.SINGLE_RIDER
            ? { waitMinutes: known === "open" ? (queue.SINGLE_RIDER.waitTime ?? null) : null }
            : null,
        };
      }),
  };
}

export type QueuesNow =
  { status: "checking" | "unknown" } | { status: "known"; rides: Queue[]; checkedAt: number };

export function queuesNow(live: ResortLive, now: number): QueuesNow {
  if (live.status !== "known") return live;
  const { rides, lastChangeAt } = live.queues;
  const expired = now - live.measuredAt > WAITS_EXPIRE_AFTER;
  const stuck =
    lastChangeAt !== null &&
    now - lastChangeAt > FEED_STUCK_AFTER &&
    rides.some(({ status }) => status === "open");
  return rides.length === 0 || expired || stuck
    ? { status: "unknown" }
    : { status: "known", rides, checkedAt: live.measuredAt };
}

export function queuesOvernight(live: ResortLive): QueuesNow {
  if (live.status !== "known") return live;
  const rides = live.queues.rides.map(
    (ride): Queue =>
      ride.status === "open"
        ? {
            ...ride,
            status: "closed",
            waitMinutes: null,
            singleRider: ride.singleRider && { waitMinutes: null },
          }
        : ride,
  );
  return rides.length === 0
    ? { status: "unknown" }
    : { status: "known", rides, checkedAt: live.measuredAt };
}

export const SHORT_WAIT_UP_TO = 20;
export const MEDIUM_WAIT_UP_TO = 45;

export function waitLength(minutes: number): "short" | "medium" | "long" {
  if (minutes <= SHORT_WAIT_UP_TO) return "short";
  return minutes <= MEDIUM_WAIT_UP_TO ? "medium" : "long";
}

export type ArrangedRide = Queue & { isFavourite: boolean };
type ArrangedRides = Record<"open" | "down" | "closed" | "unknown", ArrangedRide[]>;

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "en");

type Waiting = Pick<Queue, "name" | "waitMinutes">;

export const shortestFirst = (a: Waiting, b: Waiting) =>
  Number(a.waitMinutes === null) - Number(b.waitMinutes === null) ||
  (a.waitMinutes ?? 0) - (b.waitMinutes ?? 0) ||
  byName(a, b);

const favouritesFirst = (a: ArrangedRide, b: ArrangedRide) =>
  Number(b.isFavourite) - Number(a.isFavourite) || byName(a, b);

const isWaiting = ({ status, waitMinutes }: Queue) => status === "open" && waitMinutes !== null;

export function newlyOpenRides(before: Queue[], after: Queue[]) {
  const waitingBefore = new Set(before.filter(isWaiting).map(({ id }) => id));
  return after.filter((ride) => isWaiting(ride) && !waitingBefore.has(ride.id)).map(({ id }) => id);
}

export function keepOrder<Ride extends { id: string }>(rides: Ride[], shown: { id: string }[]) {
  const places = new Map(shown.map(({ id }, place) => [id, place]));
  const placeOf = ({ id }: Ride) => places.get(id) ?? shown.length;
  return rides.toSorted((a, b) => placeOf(a) - placeOf(b));
}

export function arrangeRides({
  queues,
  rides,
  favouriteIds,
  parkId,
}: {
  queues: Queue[];
  rides: Ride[];
  /** The live feed's ride ids. */
  favouriteIds: string[];
  parkId: string | null;
}): ArrangedRides {
  const ours = new Map(rides.map((ride) => [feedIdByRide[ride.id] ?? ride.id, ride]));
  const reported = new Set(queues.map(({ id }) => id));
  const unreportedFavourites = favouriteIds.flatMap((id): Queue[] => {
    const name = rideNames.get(id);
    return name === undefined || reported.has(id)
      ? []
      : [
          {
            id,
            name,
            parkId: null,
            status: "unknown",
            waitMinutes: null,
            premierAccess: null,
            singleRider: null,
          },
        ];
  });
  const all = [...queues, ...unreportedFavourites]
    .map((queue): ArrangedRide => {
      const ride = ours.get(queue.id);
      return {
        ...queue,
        name: ride?.name ?? queue.name,
        parkId: ride?.parkId ?? queue.parkId,
        isFavourite: favouriteIds.includes(queue.id),
      };
    })
    .filter((ride) => parkId === null || ride.parkId === parkId);
  const having = (...statuses: QueueStatus[]) =>
    all.filter(({ status }) => statuses.includes(status));
  return {
    open: having("open").toSorted(shortestFirst),
    down: having("down").toSorted(favouritesFirst),
    closed: having("closed", "refurbishment").toSorted(favouritesFirst),
    unknown: having("unknown").toSorted(favouritesFirst),
  };
}
