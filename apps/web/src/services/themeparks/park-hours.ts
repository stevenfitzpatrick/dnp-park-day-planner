import {
  formatDay,
  formatParisTime,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "@/services/live-store.ts";
import { parkByFeedId } from "./catalog/ride-feed.ts";
import type { ResortLive } from "./resort-live.ts";

export const SOON_MINUTES = 60;
const LAST_NIGHT_MAY_RUN_UNTIL = "04:00";
const CLOSED_RIDES_STAY_CLOSED_FOR = 4 * 60 * 60_000;
export const PARK_HOURS_URL =
  "https://api.themeparks.wiki/v1/entity/e8d0207f-da8a-4048-bec8-117aa946b2c2/schedule";

type Period = { opensAt: Instant; closesAt: Instant };
type Park = { id: string; name: string };
export type ParkSchedule = { park: Park; days: Period[]; earlyEntry: Period[] };
type KnownHours = { status: "known"; parks: ParkSchedule[]; measuredAt: number };
export type ParkHours = Live<KnownHours>;

export type ClosedMood = "sleeping" | "opening-soon" | "closing-soon";
export type ParkState = { park: Park } & (
  | { mood: "unknown" }
  | { mood: "sleeping"; opensAt: Instant | null }
  | { mood: "opening-soon"; opensAt: Instant; earlyEntryNow: boolean }
  | { mood: "open" | "closing-soon"; closesAt: Instant }
);
export type ResortState =
  | { status: "checking" }
  | { status: "normal"; notices: ParkState[] }
  | { status: "closed"; mood: ClosedMood; parks: ParkState[] };

const instant = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value).toISOString());
const feedSchema = z.object({
  parks: z.array(
    z.object({
      id: z.string(),
      schedule: z.array(z.looseObject({ type: z.string() })),
    }),
  ),
});
const periodsSchema = z.array(
  z
    .object({ openingTime: instant, closingTime: instant })
    .refine(({ openingTime, closingTime }) => toMs(openingTime) < toMs(closingTime))
    .transform(({ openingTime, closingTime }) => ({ opensAt: openingTime, closesAt: closingTime })),
);

export function parseParkHours(body: unknown, now: number): KnownHours | Unknown {
  const feed = feedSchema.safeParse(body);
  if (!feed.success) return UNKNOWN;
  const parks = [...parkByFeedId].map(([feedId, park]): ParkSchedule => {
    const schedule = feed.data.parks.find(({ id }) => id === feedId)?.schedule ?? [];
    const periods = (type: string) =>
      (periodsSchema.safeParse(schedule.filter((entry) => entry.type === type)).data ?? []).sort(
        (a, b) => toMs(a.opensAt) - toMs(b.opensAt),
      );
    return { park, days: periods("OPERATING"), earlyEntry: periods("EXTRA_HOURS") };
  });
  return { status: "known", parks, measuredAt: now };
}

export const createParkHoursStore = (url = PARK_HOURS_URL) =>
  createLiveStore({
    url,
    refreshEveryMinutes: 30,
    keepForMinutes: 12 * 60,
    parse: parseParkHours,
  });

export const parkHours = createParkHoursStore();

const includes = ({ opensAt, closesAt }: Period, now: Instant) =>
  toMs(opensAt) <= toMs(now) && toMs(now) < toMs(closesAt);

function parkState(
  { park, days, earlyEntry }: ParkSchedule,
  now: Instant,
  ridesOpen: boolean | null,
): ParkState {
  const running = days.find((day) => includes(day, now));
  if (running) {
    const { closesAt } = running;
    const soon = minutesBetween(now, closesAt) <= SOON_MINUTES;
    return { park, mood: soon ? "closing-soon" : "open", closesAt };
  }
  const opensAt = days.find((day) => toMs(day.opensAt) > toMs(now))?.opensAt ?? null;
  const earlyEntryNow = earlyEntry.some((period) => includes(period, now));
  if (opensAt && (earlyEntryNow || minutesBetween(now, opensAt) <= SOON_MINUTES))
    return { park, mood: "opening-soon", opensAt, earlyEntryNow };

  const listedToday = days.some((day) => parisDate(day.opensAt) === parisDate(now));
  const sawLastClosing = days.some((day) => toMs(day.closesAt) <= toMs(now));
  const mayStillBeLastNight =
    !sawLastClosing && ridesOpen !== false && formatParisTime(now) < LAST_NIGHT_MAY_RUN_UNTIL;
  if (!listedToday || mayStillBeLastNight) return { park, mood: "unknown" };
  return { park, mood: "sleeping", opensAt };
}

function anyRideRunning(live: ResortLive, parkId: string, now: Instant): boolean | null {
  if (live.status !== "known" || toMs(now) - live.measuredAt > CLOSED_RIDES_STAY_CLOSED_FOR)
    return null;
  const rides = live.queues.rides.filter((ride) => ride.parkId === parkId);
  return rides.length === 0 ? null : rides.some(({ waitMinutes }) => waitMinutes !== null);
}

export function resortState(hours: ParkHours, live: ResortLive, now: Instant): ResortState {
  if (hours.status === "checking") return { status: "checking" };
  if (hours.status === "unknown") return { status: "normal", notices: [] };
  const parks = hours.parks.map((schedule) =>
    parkState(schedule, now, anyRideRunning(live, schedule.park.id, now)),
  );
  const has = (mood: ParkState["mood"]) => parks.some((park) => park.mood === mood);
  if (has("open") || has("unknown")) {
    const known = parks.filter(({ mood }) => mood !== "unknown");
    return { status: "normal", notices: known.some(({ mood }) => mood !== "open") ? known : [] };
  }
  const mood = has("closing-soon")
    ? "closing-soon"
    : has("opening-soon")
      ? "opening-soon"
      : "sleeping";
  return { status: "closed", mood, parks };
}

export function describeOpening(opensAt: Instant | null, now: Instant): string {
  if (opensAt === null) return "Next opening time unknown";
  const day = parisDate(opensAt);
  const time = formatParisTime(opensAt);
  if (day === parisDate(now)) return `Opens at ${time}`;
  return minutesBetween(now, opensAt) < 24 * 60
    ? `Opens tomorrow at ${time}`
    : `Opens ${formatDay(day)} at ${time}`;
}
