import {
  formatParisTime,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "./live-store.ts";
import { nightNow } from "./overnight.ts";
import { parkHours } from "./park-hours.ts";
import type { QueueStatus } from "./queues.ts";
import { resortLive } from "./resort-live.ts";

export type OpenPeriod = { opensAt: Instant; closesAt: Instant };
type KnownHours = { status: "known"; periods: OpenPeriod[]; measuredAt: number };
export type RideHours = Live<KnownHours>;

const time = z.iso.datetime({ offset: true }).transform((value) => new Date(value).toISOString());
const scheduleSchema = z.object({
  schedule: z.array(z.looseObject({ type: z.string() })),
});
const openPeriodSchema = z
  .object({ openingTime: time, closingTime: time })
  .refine(({ openingTime, closingTime }) => toMs(openingTime) < toMs(closingTime))
  .transform(({ openingTime, closingTime }) => ({ opensAt: openingTime, closesAt: closingTime }));

export function parseRideHours(body: unknown, now: number): KnownHours | Unknown {
  const feed = scheduleSchema.safeParse(body);
  if (!feed.success) return UNKNOWN;
  const periods = z
    .array(openPeriodSchema)
    .safeParse(feed.data.schedule.filter(({ type }) => type === "OPERATING"));
  return periods.success ? { status: "known", periods: periods.data, measuredAt: now } : UNKNOWN;
}

export const CHECKING_CLOSING_TIME = "Checking closing time";

export function describeClosing(hours: RideHours, status: QueueStatus, now: Instant): string {
  if (hours.status === "checking") return CHECKING_CLOSING_TIME;
  if (hours.status === "unknown") return "Closing time unknown";
  const running = hours.periods.find(
    ({ opensAt, closesAt }) => toMs(opensAt) <= toMs(now) && toMs(now) < toMs(closesAt),
  );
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

const KEEP_OVERNIGHT_FOR = 12 * 60 * 60_000;

const createRideHoursStore = (id: string) =>
  createLiveStore({
    url: `https://api.themeparks.wiki/v1/entity/${encodeURIComponent(id)}/schedule`,
    refreshEveryMinutes: 30,
    parse: parseRideHours,
    pause: {
      canWait: ({ measuredAt }, now) =>
        now - measuredAt < KEEP_OVERNIGHT_FOR &&
        nightNow(parkHours.current(), resortLive.current(), new Date(now).toISOString()) !== null,
      watch: parkHours.subscribe,
    },
  });

const stores = new Map<string, ReturnType<typeof createRideHoursStore>>();

export function rideHours(id: string) {
  const store = stores.get(id) ?? createRideHoursStore(id);
  stores.set(id, store);
  return store;
}

export const forgetRideHours = () => stores.clear();
