import {
  formatParisTime,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "@/services/live-store.ts";
import { ENTITY_URL, feedInstant } from "./feed.ts";
import type { QueueStatus } from "./queues.ts";

export type OpenPeriod = { opensAt: Instant; closesAt: Instant };
type KnownHours = { status: "known"; periods: OpenPeriod[]; measuredAt: number };
export type RideHours = Live<KnownHours>;

const scheduleSchema = z.object({
  schedule: z.array(z.looseObject({ type: z.string() })),
});
export const openPeriodSchema = z
  .object({ openingTime: feedInstant, closingTime: feedInstant })
  .refine(({ openingTime, closingTime }) => toMs(openingTime) < toMs(closingTime))
  .transform(({ openingTime, closingTime }) => ({ opensAt: openingTime, closesAt: closingTime }));

export const isWithin = ({ opensAt, closesAt }: OpenPeriod, now: Instant) =>
  toMs(opensAt) <= toMs(now) && toMs(now) < toMs(closesAt);

export const readOpenPeriods = (listed: { type: string }[]): OpenPeriod[] | undefined =>
  z.array(openPeriodSchema).safeParse(listed.filter(({ type }) => type === "OPERATING")).data;

export function parseRideHours(body: unknown, now: number): KnownHours | Unknown {
  const feed = scheduleSchema.safeParse(body);
  const periods = feed.success ? readOpenPeriods(feed.data.schedule) : undefined;
  return periods ? { status: "known", periods, measuredAt: now } : UNKNOWN;
}

export const CHECKING_CLOSING_TIME = "Checking closing time";

export function describeClosing(hours: RideHours, status: QueueStatus, now: Instant): string {
  if (hours.status === "checking") return CHECKING_CLOSING_TIME;
  if (hours.status === "unknown") return "Closing time unknown";
  const running = hours.periods.find((period) => isWithin(period, now));
  const today = hours.periods
    .filter(({ opensAt }) => parisDate(opensAt) === parisDate(now))
    .toSorted((a, b) => minutesBetween(b.opensAt, a.opensAt));
  const next = today.find(({ opensAt }) => toMs(opensAt) > toMs(now));
  const period = running ?? next ?? today.at(-1);
  if (!period) return "No hours listed today";
  const closing = formatParisTime(period.closesAt);
  if (period === running && status === "open") return `Open until ${closing}`;
  return toMs(period.closesAt) > toMs(now)
    ? `Planned hours end at ${closing}`
    : `Planned hours ended at ${closing}`;
}

const createRideHoursStore = (id: string) =>
  createLiveStore({
    url: `${ENTITY_URL}/${encodeURIComponent(id)}/schedule`,
    refreshEveryMinutes: 30,
    parse: parseRideHours,
  });

const stores = new Map<string, ReturnType<typeof createRideHoursStore>>();

export function rideHours(id: string) {
  const store = stores.get(id) ?? createRideHoursStore(id);
  stores.set(id, store);
  return store;
}

export const forgetRideHours = () => stores.clear();
