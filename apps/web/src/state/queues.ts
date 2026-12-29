import type { Condition } from "@planner/planning-engine";
import { z } from "zod";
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

const attractionSchema = z.object({
  entityType: z.literal("ATTRACTION"),
  id: z.string().min(1),
  name: z.string().min(1),
  parkId: z.string().nullish().catch(null),
  status: z.string().nullish().catch(null),
  queue: z
    .object({
      STANDBY: z.object({ waitTime: z.number().int().nonnegative() }).nullish().catch(null),
      PAID_RETURN_TIME: z.object({ state: z.string() }).nullish().catch(null),
    })
    .nullish()
    .catch(null),
  lastUpdated: z.iso.datetime({ offset: true }).nullish().catch(null),
});

const tidyName = (name: string) =>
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

export const SHORT_WAIT_UP_TO = 20;
export const MEDIUM_WAIT_UP_TO = 45;

export function waitLength(minutes: number): "short" | "medium" | "long" {
  if (minutes <= SHORT_WAIT_UP_TO) return "short";
  return minutes <= MEDIUM_WAIT_UP_TO ? "medium" : "long";
}

const statusOrder: QueueStatus[] = ["open", "down", "closed", "refurbishment", "unknown"];

const shortestFirst = (a: Queue, b: Queue) =>
  statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status) ||
  Number(a.waitMinutes === null) - Number(b.waitMinutes === null) ||
  (a.waitMinutes ?? 0) - (b.waitMinutes ?? 0) ||
  a.name.localeCompare(b.name, "en");

export function arrangeQueues({
  queues,
  rides,
  favouriteIds,
  parkId,
}: {
  queues: Queue[];
  rides: Ride[];
  favouriteIds: string[];
  parkId: string | null;
}): { favourites: Queue[]; others: Queue[] } {
  const byFeedId = new Map(queues.map((queue) => [queue.id, queue]));
  const ourName = new Map(rides.map((ride) => [feedIdByRide[ride.id], ride.name]));
  const favourites = rides
    .filter(({ id }) => favouriteIds.includes(id))
    .map((ride): Queue => {
      const id = feedIdByRide[ride.id] ?? ride.id;
      const reported = byFeedId.get(id);
      return {
        id,
        name: ride.name,
        parkId: ride.parkId,
        status: reported?.status ?? "unknown",
        waitMinutes: reported?.waitMinutes ?? null,
        premierAccess: reported?.premierAccess ?? null,
      };
    });
  const isFavourite = new Set(favourites.map(({ id }) => id));
  const others = queues
    .filter(({ id }) => !isFavourite.has(id))
    .map((queue) => ({ ...queue, name: ourName.get(queue.id) ?? queue.name }));
  const arrange = (list: Queue[]) =>
    list.filter((queue) => parkId === null || queue.parkId === parkId).toSorted(shortestFirst);
  return { favourites: arrange(favourites), others: arrange(others) };
}
