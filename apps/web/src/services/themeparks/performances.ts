import { type Instant, minutesBetween, parisDate, toMs } from "@planner/planning-engine";
import { z } from "zod";
import { UNKNOWN } from "@/services/live-store.ts";
import { parkByFeedId } from "./catalog/ride-feed.ts";
import type { ResortLive } from "./resort-live.ts";

export type PerformanceKind = "parade" | "show" | "fireworks";
export type Performance = {
  code: string;
  kind: PerformanceKind;
  name: string;
  park: string | null;
  startsAt: Instant;
  durationMinutes: number | null;
};
export type NextPerformance =
  | { status: "checking" | "unknown" | "none-left" }
  | { status: "known"; performance: Performance; startsInMinutes: number };

const nightShowsWithFireworks = {
  "Disney Tales of Magic": "P1GS99",
  "Disney Cascade of Lights": "P2DS00",
};
const FIREWORKS_CODES: ReadonlySet<string> = new Set(Object.values(nightShowsWithFireworks));
const FIREWORKS_NAME = /firework/i;
const PARADE_NAME = /parade|cavalcade/i;
export const MEET_OR_VIEWING_AREA_CODE = /^P\d(M|RV)/;

const instant = z.iso
  .datetime({ offset: true })
  .transform((value): Instant => new Date(value).toISOString());

const showSchema = z.object({
  name: z.string().min(1),
  parkId: z.string().nullish(),
  externalId: z.string(),
  status: z.string(),
  showtimes: z
    .array(z.object({ startTime: instant.nullable(), endTime: instant.nullish().catch(null) }))
    .nullish(),
});

export function kindOf(code: string, name: string): PerformanceKind {
  if (FIREWORKS_CODES.has(code) || FIREWORKS_NAME.test(name)) return "fireworks";
  return PARADE_NAME.test(name) ? "parade" : "show";
}

/** The feed repeats the start time when it doesn't know the end. */
function lengthOf(startsAt: Instant, endsAt: Instant | null | undefined): number | null {
  const minutes = endsAt ? minutesBetween(startsAt, endsAt) : 0;
  return minutes > 0 ? minutes : null;
}

export const performanceOf = ({
  code,
  name,
  parkId,
  startsAt,
  endsAt,
}: {
  code: string;
  name: string;
  parkId: string | null | undefined;
  startsAt: Instant;
  endsAt: Instant | null | undefined;
}): Performance => ({
  code,
  kind: kindOf(code, name),
  name,
  park: parkByFeedId.get(parkId ?? "")?.name ?? null,
  startsAt,
  durationMinutes: lengthOf(startsAt, endsAt),
});

export function readPerformances(liveData: { entityType: string }[]): Performance[] | null {
  const shows = z
    .array(showSchema)
    .safeParse(liveData.filter(({ entityType }) => entityType === "SHOW"));
  if (!shows.success) return null;
  return shows.data
    .filter((show) => show.status === "OPERATING")
    .filter((show) => !MEET_OR_VIEWING_AREA_CODE.test(show.externalId))
    .flatMap(({ externalId: code, name, parkId, showtimes }) =>
      (showtimes ?? []).flatMap(({ startTime, endTime }): Performance[] =>
        startTime === null
          ? []
          : [performanceOf({ code, name, parkId, startsAt: startTime, endsAt: endTime })],
      ),
    )
    .sort((a, b) => toMs(a.startsAt) - toMs(b.startsAt));
}

export function nextPerformance(
  live: ResortLive,
  kind: PerformanceKind,
  now: Instant,
): NextPerformance {
  if (live.status !== "known") return live;
  const today = (live.performances ?? []).filter(
    ({ startsAt }) => parisDate(startsAt) === parisDate(now),
  );
  if (today.length === 0) return UNKNOWN;
  const performance = today.find((p) => p.kind === kind && toMs(p.startsAt) > toMs(now));
  return performance
    ? {
        status: "known",
        performance,
        startsInMinutes: minutesBetween(now, performance.startsAt),
      }
    : { status: "none-left" };
}

export function performancesLeftToday(
  live: ResortLive,
  wanted: PerformanceKind,
  now: Instant,
): Performance[] {
  if (live.status !== "known") return [];
  return (live.performances ?? []).filter(
    ({ kind, startsAt }) =>
      kind === wanted && parisDate(startsAt) === parisDate(now) && toMs(startsAt) > toMs(now),
  );
}
