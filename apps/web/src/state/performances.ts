import { type Instant, minutesBetween, parisDate, toMs } from "@planner/planning-engine";
import { z } from "zod";
import { parkByFeedId } from "../data/ride-feed.ts";
import { UNKNOWN } from "./live-store.ts";
import type { ResortLive } from "./resort-live.ts";

export type PerformanceKind = "parade" | "show";
export type Performance = {
  kind: PerformanceKind;
  name: string;
  park: string | null;
  startsAt: Instant;
};
export type NextPerformance =
  | { status: "checking" | "unknown" | "none-left" }
  | { status: "known"; performance: Performance; startsInMinutes: number };

const PARADE_NAME = /parade|cavalcade/i;
const MEET_OR_VIEWING_AREA_CODE = /^P\d(M|RV)/;

const showSchema = z.object({
  name: z.string().min(1),
  parkId: z.string().nullish(),
  externalId: z.string(),
  status: z.string(),
  showtimes: z
    .array(z.object({ startTime: z.iso.datetime({ offset: true }).nullable() }))
    .nullish(),
});

export function readPerformances(liveData: { entityType: string }[]): Performance[] | null {
  const shows = z
    .array(showSchema)
    .safeParse(liveData.filter(({ entityType }) => entityType === "SHOW"));
  if (!shows.success) return null;
  return shows.data
    .filter((show) => show.status === "OPERATING")
    .filter((show) => !MEET_OR_VIEWING_AREA_CODE.test(show.externalId))
    .flatMap(({ name, parkId, showtimes }) =>
      (showtimes ?? []).flatMap(({ startTime }): Performance[] =>
        startTime === null
          ? []
          : [
              {
                kind: PARADE_NAME.test(name) ? "parade" : "show",
                name,
                park: parkByFeedId.get(parkId ?? "")?.name ?? null,
                startsAt: new Date(startTime).toISOString(),
              },
            ],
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
