/**
 * All stored moments are UTC ISO strings. Europe/Paris only matters when a human
 * reads or types a time, so conversion lives here and nowhere else.
 */
export const PARK_TIME_ZONE = "Europe/Paris";
const MINUTE_MS = 60_000;

export type Instant = string;

export function toMs(instant: Instant): number {
  const ms = Date.parse(instant);
  if (Number.isNaN(ms)) throw new Error(`Invalid instant: ${instant}`);
  return ms;
}

export function addMinutes(instant: Instant, minutes: number): Instant {
  return new Date(toMs(instant) + minutes * MINUTE_MS).toISOString();
}

/** Whole minutes from `from` to `to`. Negative when `to` is earlier. */
export function minutesBetween(from: Instant, to: Instant): number {
  return Math.round((toMs(to) - toMs(from)) / MINUTE_MS);
}

const partsFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: PARK_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function parisParts(ms: number) {
  const parts = new Map(partsFormat.formatToParts(ms).map((p) => [p.type, p.value]));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.get(type) ?? "";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

/** "11:15" in Paris. */
export function formatParisTime(instant: Instant): string {
  return parisParts(toMs(instant)).time;
}

/** "2026-06-10" in Paris. */
export function parisDate(instant: Instant): string {
  return parisParts(toMs(instant)).date;
}

/**
 * Convert a Paris wall-clock time to an instant. Tries both offsets Paris uses, so it is
 * correct on daylight-saving days. A time skipped by the spring change is null; a repeated
 * autumn time resolves to its first occurrence.
 */
export function parisTimeToInstantOrNull(date: string, time: string): Instant | null {
  for (const offset of ["+02:00", "+01:00"]) {
    const ms = Date.parse(`${date}T${time}:00${offset}`);
    if (Number.isNaN(ms)) return null;
    const local = parisParts(ms);
    if (local.date === date && local.time === time) return new Date(ms).toISOString();
  }
  return null;
}

export function parisTimeToInstant(date: string, time: string): Instant {
  const instant = parisTimeToInstantOrNull(date, time);
  if (instant === null) throw new Error(`Not a valid Paris time: ${date} ${time}`);
  return instant;
}

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: PARK_TIME_ZONE,
  month: "long",
  year: "numeric",
});

/** "June 2026" in Paris. */
export function formatParisMonth(instant: Instant): string {
  return monthFormat.format(toMs(instant));
}

const DAY_MS = 24 * 60 * MINUTE_MS;

export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / DAY_MS;
}

export const countOf = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;

export function formatTripLength(first: string, last: string): string {
  const nights = daysBetween(first, last);
  const days = countOf(nights + 1, "day");
  return nights === 0 ? days : `${days}, ${countOf(nights, "night")}`;
}

export function listDays(first: string, last: string): string[] {
  return Array.from({ length: Math.max(0, daysBetween(first, last) + 1) }, (_, i) =>
    new Date(Date.parse(first) + i * DAY_MS).toISOString().slice(0, 10),
  );
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "long",
});

const shortDayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});

/** "6 Jan" */
const weekdayFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long" });

export function formatWeekday(date: string): string {
  return weekdayFormat.format(Date.parse(date));
}

export function formatShortDay(date: string): string {
  return shortDayFormat.format(Date.parse(date));
}

export function formatDay(date: string): string {
  return dayFormat.format(Date.parse(date)).replace(",", "");
}
