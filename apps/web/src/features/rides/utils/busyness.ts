import { rideFacts } from "@/services/themeparks/catalog/ride-facts.ts";
import type { Queue, QueuesNow } from "@/services/themeparks/queues.ts";
import { usualQueueMinutes } from "../data/usual-queues.ts";

export const busyLevels = ["quiet", "usual", "busy", "very-busy"] as const;
export type BusyLevel = (typeof busyLevels)[number];
export type Busyness =
  | { status: "checking" | "unknown" | "too-few-queues" | "rides-closed" }
  | { status: "known"; level: BusyLevel; percentOfUsual: number };
export type BigRide = { id: string; name: string; waitMinutes: number };

const FEWEST_QUEUES_TO_JUDGE = 5;
const BIG_RIDE_USUAL_QUEUE = 40;

function levelOf(percentOfUsual: number): BusyLevel {
  if (percentOfUsual <= 80) return "quiet";
  if (percentOfUsual < 120) return "usual";
  return percentOfUsual < 150 ? "busy" : "very-busy";
}

export const isBigRide = (id: string) =>
  rideFacts.get(id)?.kind === "thrill" || (usualQueueMinutes.get(id) ?? 0) >= BIG_RIDE_USUAL_QUEUE;

const ridesIn = (rides: Queue[], parkId: string) => rides.filter((ride) => ride.parkId === parkId);

const comparable = (rides: Queue[]) =>
  rides.flatMap(({ id, name, waitMinutes }) => {
    const usual = usualQueueMinutes.get(id);
    return usual && waitMinutes !== null ? [{ id, name, waitMinutes, usual }] : [];
  });

export function parkBusyness(queues: QueuesNow, parkId: string): Busyness {
  if (queues.status !== "known") return { status: queues.status };
  const rides = ridesIn(queues.rides, parkId);
  if (rides.length === 0 || rides.every(({ status }) => status === "unknown"))
    return { status: "unknown" };
  if (rides.every(({ status }) => status !== "open" && status !== "unknown"))
    return { status: "rides-closed" };
  const compared = comparable(rides);
  if (compared.length < FEWEST_QUEUES_TO_JUDGE) return { status: "too-few-queues" };
  const now = compared.reduce((total, { waitMinutes }) => total + waitMinutes, 0);
  const usual = compared.reduce((total, ride) => total + ride.usual, 0);
  const percentOfUsual = Math.round((now / usual) * 20) * 5;
  return { status: "known", level: levelOf(percentOfUsual), percentOfUsual };
}

export function shortestBigRide(queues: QueuesNow, parkId: string): BigRide | null {
  if (queues.status !== "known") return null;
  const [shortest] = comparable(ridesIn(queues.rides, parkId))
    .filter(({ id }) => isBigRide(id))
    .toSorted((a, b) => a.waitMinutes - b.waitMinutes || b.usual - a.usual);
  return shortest
    ? { id: shortest.id, name: shortest.name, waitMinutes: shortest.waitMinutes }
    : null;
}
