import type { Instant } from "@planner/planning-engine";
import { CalendarDays } from "lucide-react";
import { useSyncExternalStore } from "react";
import { AboutTheWeather } from "@/features/weather/components/about-the-weather.tsx";
import { WeatherIcon } from "@/features/weather/components/weather-icon.tsx";
import {
  resortForecast,
  type TripDayWeather,
  weatherForTrip,
} from "@/features/weather/state/daily-forecast.ts";
import { openingWeatherWords } from "@/features/weather/utils/opening-weather.ts";

export function OpeningWeather({ day, now }: { day: string; now: Instant }) {
  const forecast = useSyncExternalStore(resortForecast.subscribe, resortForecast.current);
  const [weather] = weatherForTrip({ first: day, last: day }, forecast, now).days;
  if (!weather) return null;
  const { headline, tip } = openingWeatherWords(weather, now);
  return (
    <div className="min-h-[10.5rem] rounded-2xl bg-paper p-4">
      <div className="flex items-center gap-4">
        <span className="grid size-[44px] shrink-0 place-items-center rounded-full bg-night text-white">
          {weather.kind === "forecast" ? (
            <WeatherIcon sky={weather.sky} isDay />
          ) : (
            <CalendarDays aria-hidden="true" size={22} />
          )}
        </span>
        <h3 className="min-w-0 flex-1 text-balance font-bold leading-tight">{headline}</h3>
        <AboutTheWeather />
      </div>
      {weather.kind !== "checking" && (
        <div className="arrives mt-2 space-y-1">
          <p>{tip}</p>
          <p className="text-muted text-sm">{describeFigures(weather)}</p>
        </div>
      )}
    </div>
  );
}

function describeFigures(weather: TripDayWeather): string {
  if (weather.kind !== "forecast" && weather.kind !== "usual") return "";
  const temperatures = `High ${Math.round(weather.highC)}°, low ${Math.round(weather.lowC)}°.`;
  if (weather.kind === "usual") return `${temperatures} Rain ${weather.rainyDaysInTen} days in 10.`;
  return weather.rainChance === null
    ? `${temperatures} Rain chance unknown.`
    : `${temperatures} ${Math.round(weather.rainChance)}% chance of rain.`;
}
