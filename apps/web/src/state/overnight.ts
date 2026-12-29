import {
  addMinutes,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { type ParkHours, resortState } from "./park-hours.ts";
import type { ResortLive } from "./resort-live.ts";

const MARGIN_MINUTES = 30;
const LOOK_AGAIN_FOR_SHOWS_AFTER = 60;

export type Night = { quietSince: Instant | null; checksResumeAt: Instant | null };

const byTime = (a: Instant, b: Instant) => toMs(a) - toMs(b);

export function nightNow(hours: ParkHours, live: ResortLive, now: Instant): Night | null {
  const state = resortState(hours, live, now);
  if (hours.status !== "known" || state.status !== "closed") return null;
  if (state.parks.some(({ mood }) => mood !== "sleeping")) return null;
  const busy = hours.parks
    .flatMap(({ days, earlyEntry }) => [...days, ...earlyEntry])
    .map(({ opensAt, closesAt }) => ({
      from: addMinutes(opensAt, -MARGIN_MINUTES),
      until: addMinutes(closesAt, MARGIN_MINUTES),
    }));
  if (busy.some(({ from, until }) => toMs(from) <= toMs(now) && toMs(now) < toMs(until)))
    return null;
  const past = busy.map(({ until }) => until).filter((until) => toMs(until) <= toMs(now));
  const ahead = busy.map(({ from }) => from).filter((from) => toMs(from) > toMs(now));
  return {
    quietSince: past.toSorted(byTime).at(-1) ?? null,
    checksResumeAt: ahead.toSorted(byTime)[0] ?? null,
  };
}

export function nightOfReading(hours: ParkHours, live: ResortLive, now: Instant): Night | null {
  const night = nightNow(hours, live, now);
  if (!night || live.status !== "known") return null;
  const { quietSince } = night;
  return quietSince === null || live.measuredAt >= toMs(quietSince) ? night : null;
}

export function lastsTheNight(hours: ParkHours, live: ResortLive, now: Instant): boolean {
  if (live.status !== "known" || !nightOfReading(hours, live, now)) return false;
  const hasTodaysShows = (live.performances ?? []).some(
    ({ startsAt }) => parisDate(startsAt) === parisDate(now),
  );
  const measuredAt = new Date(live.measuredAt).toISOString();
  return hasTodaysShows || minutesBetween(measuredAt, now) < LOOK_AGAIN_FOR_SHOWS_AFTER;
}
