import {
  addMinutes,
  daysBetween,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { formatDuration } from "../ui/format.ts";
import {
  createParkHoursStore,
  PARK_HOURS_URL,
  type ParkSchedule,
  parkHours,
} from "./park-hours.ts";
import type { Performance } from "./performances.ts";
import type { Booking } from "./trip.ts";

const DAYS_IN_THE_SHARED_FEED = 28;
const EVEN_GAPS_WORTH_NAMING = 3;

const monthStores = new Map<string, ReturnType<typeof createParkHoursStore>>();

export function parkHoursFor(day: string, today: string) {
  const ahead = daysBetween(today, day);
  if (ahead >= 0 && ahead < DAYS_IN_THE_SHARED_FEED) return parkHours;
  const month = day.slice(0, 7).replace("-", "/");
  const store = monthStores.get(month) ?? createParkHoursStore(`${PARK_HOURS_URL}/${month}`);
  monthStores.set(month, store);
  return store;
}

export const forgetMonthsOfParkHours = () => monthStores.clear();

export function hoursOn({ days, earlyEntry }: ParkSchedule, day: string) {
  const onDay = ({ opensAt }: { opensAt: Instant }) => parisDate(opensAt) === day;
  const hours = days.find(onDay);
  return hours ? { ...hours, earlyEntryFrom: earlyEntry.find(onDay)?.opensAt ?? null } : null;
}

export function howSoon(instant: Instant, now: Instant): string {
  const days = daysBetween(parisDate(now), parisDate(instant));
  if (days <= 0) return `in ${formatDuration(minutesBetween(now, instant))}`;
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

export function describeHours(
  { opensAt, closesAt }: { opensAt: Instant; closesAt: Instant },
  now: Instant,
): string {
  if (toMs(now) < toMs(opensAt)) return `Opens ${howSoon(opensAt, now)}`;
  if (toMs(now) < toMs(closesAt))
    return `Closes in ${formatDuration(minutesBetween(now, closesAt))}`;
  return "Closed for the day";
}

export type BookingProgress = "ahead" | "started" | "over";

export function bookingProgress(booking: Booking, now: Instant): BookingProgress {
  if (toMs(now) <= toMs(booking.startsAt)) return "ahead";
  return toMs(now) < toMs(addMinutes(booking.startsAt, booking.durationMinutes))
    ? "started"
    : "over";
}

export type DayShow = {
  code: string;
  kind: Performance["kind"];
  name: string;
  park: string | null;
  next: Instant;
  later: Instant[];
};

export function showsOnDay(performances: Performance[], day: string, now: Instant) {
  const byShow = Map.groupBy(
    performances.filter(({ startsAt }) => parisDate(startsAt) === day),
    ({ code, name }) => `${code} ${name}`,
  );
  const upcoming: DayShow[] = [];
  let finished = 0;
  for (const times of byShow.values()) {
    const [first] = times;
    const [next, ...later] = times.flatMap(({ startsAt }) =>
      toMs(startsAt) > toMs(now) ? [startsAt] : [],
    );
    if (first && next) upcoming.push({ ...first, next, later });
    else finished += 1;
  }
  return { upcoming: upcoming.sort((a, b) => toMs(a.next) - toMs(b.next)), finished };
}

const HALF_AN_HOUR = 30;
const ROOM_AFTER_THE_LAST_SHOW = 15;
const PERCENT_A_TIME_TAKES_UP = 8.5;

export type TimelineMark = { instant: Instant; at: number; row: number };
export type TimelineShow = { show: DayShow; marks: TimelineMark[]; gap: number | null };

export function showTimeline(shows: DayShow[], now: Instant) {
  const times = shows.flatMap(({ next, later }) => [next, ...later]);
  const last = times.toSorted((a, b) => toMs(a) - toMs(b)).at(-1);
  if (!last) return null;
  const minutePastHalfHour = Math.floor(toMs(now) / 60_000) % HALF_AN_HOUR;
  const start = addMinutes(now, -minutePastHalfHour);
  const length = minutesBetween(start, last) + ROOM_AFTER_THE_LAST_SHOW;
  const placeOf = (instant: Instant) => (100 * minutesBetween(start, instant)) / length;

  const firstHour = Math.ceil(toMs(start) / 3_600_000);
  const lastHour = Math.floor(toMs(last) / 3_600_000);
  const hourGap = Math.ceil((PERCENT_A_TIME_TAKES_UP * length) / 100 / 60);
  const hours = Array.from({ length: Math.max(0, lastHour - firstHour + 1) }, (_, i) =>
    new Date((firstHour + i) * 3_600_000).toISOString(),
  )
    .filter((_, i) => i % hourGap === 0)
    .map((instant) => ({ instant, at: placeOf(instant) }));

  const markTimes = (instants: Instant[]) => {
    const rowEnds: number[] = [];
    return instants.map((instant): TimelineMark => {
      const at = placeOf(instant);
      const free = rowEnds.findIndex((end) => at - end >= PERCENT_A_TIME_TAKES_UP);
      const row = free === -1 ? rowEnds.length : free;
      rowEnds[row] = at;
      return { instant, at, row };
    });
  };
  return {
    nowAt: placeOf(now),
    hours,
    shows: shows.map((show): TimelineShow => {
      const gap = evenGap([show.next, ...show.later]);
      const final = show.later.at(-1);
      return {
        show,
        gap,
        marks: markTimes(gap && final ? [show.next, final] : [show.next, ...show.later]),
      };
    }),
  };
}

export function evenGap(times: Instant[]): number | null {
  const gaps = times.slice(1).map((time, i) => minutesBetween(times[i] ?? time, time));
  const [gap] = gaps;
  return gap !== undefined &&
    gaps.length >= EVEN_GAPS_WORTH_NAMING &&
    gaps.every((other) => other === gap)
    ? gap
    : null;
}
