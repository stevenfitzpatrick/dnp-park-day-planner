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
 * correct on daylight-saving days. A time skipped by the spring change throws; a repeated
 * autumn time resolves to its first occurrence.
 */
export function parisTimeToInstant(date: string, time: string): Instant {
  for (const offset of ["+02:00", "+01:00"]) {
    const ms = Date.parse(`${date}T${time}:00${offset}`);
    if (Number.isNaN(ms)) break;
    const local = parisParts(ms);
    if (local.date === date && local.time === time) return new Date(ms).toISOString();
  }
  throw new Error(`Not a valid Paris time: ${date} ${time}`);
}
