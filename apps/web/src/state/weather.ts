import { z } from "zod";

export type Sky =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "icy-rain"
  | "snow"
  | "thunder";

export type Weather =
  | { status: "checking" }
  | { status: "unknown" }
  | {
      status: "known";
      sky: Sky;
      isDay: boolean;
      windy: boolean | null;
      temperatureC: number;
      measuredAt: number;
    };

const MINUTE = 60_000;
const REFRESH_EVERY = 15 * MINUTE;
const RETRY_AFTER = 5 * MINUTE;
const TOO_OLD = 60 * MINUTE;
const GIVE_UP_AFTER = 10_000;
const FRESH_BREEZE_KMH = 29;

const RESORT_WEATHER_URL = `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: "48.87",
  longitude: "2.78",
  current: "temperature_2m,weather_code,is_day,wind_speed_10m",
  timeformat: "unixtime",
})}`;

const skyByCode = new Map<number, Sky>([
  [0, "clear"],
  [1, "clear"],
  [2, "partly-cloudy"],
  [3, "cloudy"],
  [45, "fog"],
  [48, "fog"],
  [51, "drizzle"],
  [53, "drizzle"],
  [55, "drizzle"],
  [56, "icy-rain"],
  [57, "icy-rain"],
  [61, "rain"],
  [63, "rain"],
  [65, "rain"],
  [66, "icy-rain"],
  [67, "icy-rain"],
  [71, "snow"],
  [73, "snow"],
  [75, "snow"],
  [77, "snow"],
  [80, "rain"],
  [81, "rain"],
  [82, "rain"],
  [85, "snow"],
  [86, "snow"],
  [95, "thunder"],
  [96, "thunder"],
  [97, "thunder"],
  [99, "thunder"],
]);

const responseSchema = z.object({
  current: z.object({
    time: z.int(),
    temperature_2m: z.number(),
    weather_code: z.int(),
    is_day: z.literal([0, 1]),
    wind_speed_10m: z.number().nullable().catch(null),
  }),
});

const CHECKING: Weather = { status: "checking" };
const UNKNOWN: Weather = { status: "unknown" };

export function parseWeather(body: unknown, now: number): Weather {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) return UNKNOWN;
  const { time, temperature_2m, weather_code, is_day, wind_speed_10m } = parsed.data.current;
  const sky = skyByCode.get(weather_code);
  if (!sky) return UNKNOWN;
  return withoutOldNews(
    {
      status: "known",
      sky,
      isDay: is_day === 1,
      windy: wind_speed_10m === null ? null : wind_speed_10m >= FRESH_BREEZE_KMH,
      temperatureC: temperature_2m,
      measuredAt: time * 1000,
    },
    now,
  );
}

function withoutOldNews(weather: Weather, now: number): Weather {
  return weather.status === "known" && now - weather.measuredAt > TOO_OLD ? UNKNOWN : weather;
}

async function fetchWeather(signal: AbortSignal): Promise<Weather> {
  try {
    const response = await fetch(RESORT_WEATHER_URL, {
      credentials: "omit",
      signal: AbortSignal.any([signal, AbortSignal.timeout(GIVE_UP_AFTER)]),
    });
    return response.ok ? parseWeather(await response.json(), Date.now()) : UNKNOWN;
  } catch {
    return UNKNOWN;
  }
}

export function createWeatherStore() {
  const listeners = new Set<() => void>();
  let weather = CHECKING;
  let refreshDueAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let session: AbortController | undefined;

  const show = (next: Weather) => {
    if (next === weather) return;
    weather = next;
    for (const listener of listeners) listener();
  };

  const refresh = async ({ signal }: AbortController) => {
    clearTimeout(timer);
    refreshDueAt = Number.POSITIVE_INFINITY;
    const latest = await fetchWeather(signal);
    if (signal.aborted) return;
    const arrived = latest.status === "known";
    show(arrived || weather.status !== "known" ? latest : withoutOldNews(weather, Date.now()));
    const wait = arrived ? REFRESH_EVERY : RETRY_AFTER;
    refreshDueAt = Date.now() + wait;
    timer = setTimeout(refreshIfDue, wait);
  };

  const refreshIfDue = () => {
    if (!session || document.visibilityState === "hidden") return;
    show(withoutOldNews(weather, Date.now()));
    if (Date.now() >= refreshDueAt) void refresh(session);
  };

  const start = () => {
    session = new AbortController();
    document.addEventListener("visibilitychange", refreshIfDue, { signal: session.signal });
    void refresh(session);
  };

  const stop = () => {
    session?.abort();
    session = undefined;
    clearTimeout(timer);
    weather = CHECKING;
  };

  return {
    current: () => weather,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (listeners.size === 1) start();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
  };
}

export const resortWeather = createWeatherStore();
