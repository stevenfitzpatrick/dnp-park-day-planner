import { z } from "zod";
import {
  createLiveStore,
  type Live,
  UNKNOWN,
  type Unknown,
  withoutOldNews,
} from "@/services/live-store.ts";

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

const skyWords: Record<Sky, string> = {
  clear: "clear",
  "partly-cloudy": "partly cloudy",
  cloudy: "cloudy",
  fog: "foggy",
  drizzle: "drizzle",
  rain: "rain",
  "icy-rain": "icy rain",
  snow: "snow",
  thunder: "thunder",
};

export const describeSky = (sky: Sky, isDay: boolean) =>
  sky === "clear" && isDay ? "sunny" : skyWords[sky];

type KnownWeather = {
  status: "known";
  sky: Sky;
  isDay: boolean;
  windy: boolean | null;
  temperatureC: number;
  measuredAt: number;
};
export type Weather = Live<KnownWeather>;

const FRESH_BREEZE_KMH = 29;

export const resortForecastUrl = (questions: Record<string, string>) =>
  `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
    latitude: "48.87",
    longitude: "2.78",
    ...questions,
  })}`;

const RESORT_WEATHER_URL = resortForecastUrl({
  current: "temperature_2m,weather_code,is_day,wind_speed_10m",
  timeformat: "unixtime",
});

export const skyByCode = new Map<number, Sky>([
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

export function parseWeather(body: unknown, now: number): KnownWeather | Unknown {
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

export const createWeatherStore = () =>
  createLiveStore({
    url: RESORT_WEATHER_URL,
    refreshEveryMinutes: 15,
    parse: parseWeather,
  });

export const resortWeather = createWeatherStore();
