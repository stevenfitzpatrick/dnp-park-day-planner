import { daysBetween, listDays, parisDate } from "@planner/planning-engine";
import { z } from "zod";
import type { TripDates } from "@/features/trips/utils/trip.ts";
import { createLiveStore, type Live, UNKNOWN, type Unknown } from "@/services/live-store.ts";
import { type UsualWeather, usualWeatherOn } from "../data/usual-weather.ts";
import { resortForecastUrl, type Sky, skyByCode } from "./weather.ts";

const DAYS_COVERED = 16;
const EARLY_AFTER_DAYS = 7;
const KEEP_FOR_MINUTES = 12 * 60;

type DayForecast = { sky: Sky; highC: number; lowC: number; rainChance: number | null };
type KnownForecast = {
  status: "known";
  byDay: ReadonlyMap<string, DayForecast>;
  measuredAt: number;
};
export type Forecast = Live<KnownForecast>;

const responseSchema = z.object({
  daily: z.object({
    time: z.array(z.iso.date()),
    weather_code: z.array(z.int().nullable()),
    temperature_2m_max: z.array(z.number().nullable()),
    temperature_2m_min: z.array(z.number().nullable()),
    precipitation_probability_max: z.array(z.number().nullable()).catch([]),
  }),
});

export function parseForecast(body: unknown, now: number): KnownForecast | Unknown {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) return UNKNOWN;
  const { daily } = parsed.data;
  const byDay = new Map<string, DayForecast>();
  for (const [i, day] of daily.time.entries()) {
    const sky = skyByCode.get(daily.weather_code[i] ?? Number.NaN);
    const highC = daily.temperature_2m_max[i] ?? null;
    const lowC = daily.temperature_2m_min[i] ?? null;
    if (!sky || highC === null || lowC === null) continue;
    byDay.set(day, {
      sky,
      highC,
      lowC,
      rainChance: daily.precipitation_probability_max[i] ?? null,
    });
  }
  return byDay.size === 0 ? UNKNOWN : { status: "known", byDay, measuredAt: now };
}

export const resortForecast = createLiveStore({
  url: resortForecastUrl({
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "Europe/Paris",
    forecast_days: String(DAYS_COVERED),
  }),
  refreshEveryMinutes: 60,
  keepForMinutes: KEEP_FOR_MINUTES,
  parse: parseForecast,
});

export type TripDayWeather = { day: string } & (
  | { kind: "passed" | "checking" | "unknown" }
  | ({ kind: "forecast"; isEarly: boolean } & DayForecast)
  | ({ kind: "usual" } & UsualWeather)
);

export function weatherForTrip(
  { first, last }: TripDates,
  forecast: Forecast,
  now: string,
): { days: TripDayWeather[]; isMissingForecast: boolean } {
  const today = parisDate(now);
  const isCovered = (day: string) => day >= today && daysBetween(today, day) < DAYS_COVERED;
  const days = listDays(first, last);
  return {
    days: days.map((day): TripDayWeather => {
      if (day < today) return { day, kind: "passed" };
      if (forecast.status === "checking" && isCovered(day)) return { day, kind: "checking" };
      const known = forecast.status === "known" ? forecast.byDay.get(day) : undefined;
      if (known)
        return {
          day,
          kind: "forecast",
          isEarly: daysBetween(today, day) > EARLY_AFTER_DAYS,
          ...known,
        };
      const usual = usualWeatherOn(day);
      return usual ? { day, kind: "usual", ...usual } : { day, kind: "unknown" };
    }),
    isMissingForecast: forecast.status === "unknown" && days.some(isCovered),
  };
}
