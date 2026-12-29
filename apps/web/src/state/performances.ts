import { type Instant, minutesBetween, parisDate, toMs } from "@planner/planning-engine";
import { z } from "zod";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "./live-store.ts";

export type PerformanceKind = "parade" | "show";
export type Performance = {
  kind: PerformanceKind;
  name: string;
  park: string | null;
  startsAt: Instant;
};
type KnownPerformances = { status: "known"; performances: Performance[]; measuredAt: number };
export type Performances = Live<KnownPerformances>;
export type NextPerformance =
  | { status: "checking" | "unknown" | "none-left" }
  | { status: "known"; performance: Performance; startsInMinutes: number };

const RESORT_LIVE_URL =
  "https://api.themeparks.wiki/v1/entity/e8d0207f-da8a-4048-bec8-117aa946b2c2/live";

const parkNames = new Map([
  ["dae968d5-630d-4719-8b06-3d107e944401", "Disneyland Park"],
  ["ca888437-ebb4-4d50-aed2-d227f7096968", "Disney Adventure World"],
]);

const PARADE_NAME = /parade|cavalcade/i;
const MEET_OR_VIEWING_AREA_CODE = /^P\d(M|RV)/;

const feedSchema = z.object({ liveData: z.array(z.looseObject({ entityType: z.string() })) });
const showSchema = z.object({
  name: z.string().min(1),
  parkId: z.string().nullish(),
  externalId: z.string(),
  status: z.string(),
  showtimes: z
    .array(z.object({ startTime: z.iso.datetime({ offset: true }).nullable() }))
    .nullish(),
});

export function parsePerformances(body: unknown, now: number): KnownPerformances | Unknown {
  const feed = feedSchema.safeParse(body);
  if (!feed.success) return UNKNOWN;
  const shows = z
    .array(showSchema)
    .safeParse(feed.data.liveData.filter(({ entityType }) => entityType === "SHOW"));
  if (!shows.success) return UNKNOWN;
  const performances = shows.data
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
                park: parkNames.get(parkId ?? "") ?? null,
                startsAt: new Date(startTime).toISOString(),
              },
            ],
      ),
    )
    .sort((a, b) => toMs(a.startsAt) - toMs(b.startsAt));
  return { status: "known", performances, measuredAt: now };
}

export function nextPerformance(
  live: Performances,
  kind: PerformanceKind,
  now: Instant,
): NextPerformance {
  if (live.status !== "known") return live;
  const today = live.performances.filter(({ startsAt }) => parisDate(startsAt) === parisDate(now));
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

export const createPerformancesStore = () =>
  createLiveStore({ url: RESORT_LIVE_URL, parse: parsePerformances });

export const resortPerformances = createPerformancesStore();
