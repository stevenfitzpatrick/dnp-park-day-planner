import type { Condition, Instant } from "@planner/planning-engine";
import { z } from "zod";
import { rideNames } from "./catalog/ride-facts.ts";
import { feedIdByRide, notRideIds, parkByFeedId } from "./catalog/ride-feed.ts";
import type { ResortLive } from "./resort-live.ts";

export type QueueStatus = Condition["status"] | "refurbishment";
export type PremierAccess = {
  sale: "available" | "full" | "finished";
  priceEuros: number | null;
  nextSlot: { startsAt: Instant; endsAt: Instant } | null;
};
export type Queue = {
  id: string;
  name: string;
  parkId: string | null;
  status: QueueStatus;
  waitMinutes: number | null;
  premierAccess: PremierAccess | null;
  singleRider: { waitMinutes: number | null } | null;
  statusSince: number | null;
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

const premierAccessSales = new Map<string, PremierAccess["sale"]>([
  ["AVAILABLE", "available"],
  ["TEMP_FULL", "full"],
  ["FINISHED", "finished"],
]);

const waitSchema = z.object({ waitTime: z.number().int().nonnegative().nullish().catch(null) });

const instant = z.iso
  .datetime({ offset: true })
  .transform((value): Instant => new Date(value).toISOString());
const premierAccessSchema = z.object({
  state: z.string(),
  price: z
    .object({ amount: z.number().positive(), currency: z.literal("EUR") })
    .nullish()
    .catch(null),
  returnStart: instant.nullish().catch(null),
  returnEnd: instant.nullish().catch(null),
});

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
      PAID_RETURN_TIME: premierAccessSchema.nullish().catch(null),
    })
    .nullish()
    .catch(null),
  lastUpdated: z.iso.datetime({ offset: true }).nullish().catch(null),
});

function readPremierAccess(
  feed: z.infer<typeof premierAccessSchema> | null | undefined,
): PremierAccess | null {
  const sale = premierAccessSales.get(feed?.state ?? "");
  if (!feed || !sale) return null;
  const { price, returnStart: startsAt, returnEnd: endsAt } = feed;
  return {
    sale,
    priceEuros: price ? price.amount / 100 : null,
    nextSlot: sale === "available" && startsAt && endsAt ? { startsAt, endsAt } : null,
  };
}

export const rideName = (id: string, feedName: string) =>
  rideNames.get(id) ??
  feedName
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
      .map(({ id, name, parkId, status, queue, lastUpdated }) => {
        const known = statuses.get(status ?? "") ?? "unknown";
        return {
          id,
          name: rideName(id, name),
          parkId: parkByFeedId.get(parkId ?? "")?.id ?? null,
          status: known,
          waitMinutes: known === "open" ? (queue?.STANDBY?.waitTime ?? null) : null,
          premierAccess: readPremierAccess(queue?.PAID_RETURN_TIME),
          singleRider: queue?.SINGLE_RIDER
            ? { waitMinutes: known === "open" ? (queue.SINGLE_RIDER.waitTime ?? null) : null }
            : null,
          statusSince: lastUpdated ? Date.parse(lastUpdated) : null,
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
            statusSince: null,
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
