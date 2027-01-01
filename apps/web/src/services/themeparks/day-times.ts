import {
  addMinutes,
  daysBetween,
  formatParisTime,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import type { Booking } from "@/features/trips/utils/trip.ts";
import { formatDuration } from "@/shared/utils/format.ts";
import {
  createParkHoursStore,
  PARK_HOURS_URL,
  type ParkSchedule,
  parkHours,
} from "./park-hours.ts";
import type { Performance } from "./performances.ts";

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

type DayHours = ReturnType<typeof hoursOn>;

export function hoursByPark(
  schedules: ParkSchedule[],
  day: string,
  onlyParkId?: string,
): { name: string | null; hours: DayHours }[] {
  const groups = schedules
    .filter(({ park }) => onlyParkId === undefined || park.id === onlyParkId)
    .map((schedule) => ({ name: schedule.park.name, hours: hoursOn(schedule, day) }));
  const [first, ...others] = groups;
  const isSame = (hours: DayHours) =>
    hours?.opensAt === first?.hours?.opensAt &&
    hours?.closesAt === first?.hours?.closesAt &&
    hours?.earlyEntryFrom === first?.hours?.earlyEntryFrom;
  return first && others.length > 0 && others.every(({ hours }) => isSame(hours))
    ? [{ name: null, hours: first.hours }]
    : groups;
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
  durationMinutes: number | null;
  next: Instant;
  later: Instant[];
  hasStarted: boolean;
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
    if (first && next)
      upcoming.push({ ...first, next, later, hasStarted: first.startsAt !== next });
    else finished += 1;
  }
  return { upcoming: upcoming.sort((a, b) => toMs(a.next) - toMs(b.next)), finished };
}

export type PartOfDay = { id: string; name: string; shows: DayShow[] };

const STARTING_SOON_MINUTES = 60;
const AFTERNOON_FROM = "12:00";
const EVENING_FROM = "18:00";

export function partsOfDay(shows: DayShow[], now: Instant | null): PartOfDay[] {
  const parts = now
    ? { soon: "Starting within the hour", later: "Later today", evening: "This evening" }
    : { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };
  const byPart: ReadonlyMap<string, DayShow[]> = Map.groupBy(shows, ({ next }) => {
    if (now && minutesBetween(now, next) <= STARTING_SOON_MINUTES) return "soon";
    const time = formatParisTime(next);
    if (time >= EVENING_FROM) return "evening";
    if (now) return "later";
    return time < AFTERNOON_FROM ? "morning" : "afternoon";
  });
  return Object.entries(parts).flatMap(([id, name]) => {
    const inPart = byPart.get(id);
    return inPart ? [{ id, name, shows: inPart }] : [];
  });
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
