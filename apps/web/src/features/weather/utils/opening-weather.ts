import {
  daysBetween,
  formatDay,
  type Instant,
  minutesBetween,
  parisDate,
} from "@planner/planning-engine";
import type { ParkState } from "@/services/themeparks/park-hours.ts";
import type { TripDayWeather } from "../state/daily-forecast.ts";
import type { Sky } from "../state/weather.ts";

const RAIN_LIKELY_PERCENT = 40;
const COLD_HIGH_C = 8;
const COLD_LOW_C = 7;
const HOT_HIGH_C = 27;

const skyMessages: Record<Sky, { headline: string; tip: string; isWet: boolean }> = {
  clear: { headline: "Sunshine", tip: "A bright day for the parks.", isWet: false },
  "partly-cloudy": {
    headline: "Sun and clouds",
    tip: "A fine day to be outdoors.",
    isWet: false,
  },
  cloudy: {
    headline: "Cloudy",
    tip: "Grey skies, but the rides are just as fun.",
    isWet: false,
  },
  fog: { headline: "Fog", tip: "The castle may be hiding in the mist.", isWet: false },
  drizzle: { headline: "Drizzle", tip: "A light raincoat should do.", isWet: true },
  rain: { headline: "Rain", tip: "Pack raincoats and spare socks.", isWet: true },
  "icy-rain": { headline: "Icy rain", tip: "Wear shoes with good grip.", isWet: true },
  snow: { headline: "Snow", tip: "Watch your step on the paths.", isWet: true },
  thunder: {
    headline: "Thunderstorms",
    tip: "Pack raincoats. Outdoor rides may pause.",
    isWet: true,
  },
};

const canBeCalledPossibleRain = new Set<Sky>([
  "clear",
  "partly-cloudy",
  "cloudy",
  "fog",
  "drizzle",
  "rain",
]);

export function openingDay(parks: ParkState[]): string | null {
  const openings = parks.flatMap((park) =>
    park.mood === "sleeping" && park.opensAt ? [park.opensAt] : [],
  );
  const [first, ...rest] = openings;
  if (!first) return null;
  return parisDate(rest.reduce((a, b) => (minutesBetween(a, b) < 0 ? b : a), first));
}

function nameDay(day: string, now: Instant): string {
  const daysAhead = daysBetween(parisDate(now), day);
  if (daysAhead === 0) return "today";
  return daysAhead === 1 ? "tomorrow" : formatDay(day);
}

function describeTemperature(highC: number, lowC: number): string | null {
  if (Math.round(highC) >= HOT_HIGH_C) return "Bring sun cream and plenty of water.";
  if (Math.round(highC) <= COLD_HIGH_C) return "Wrap up warm, with hats and gloves.";
  if (Math.round(lowC) <= COLD_LOW_C) return "Bring a warm layer for the start and end of the day.";
  return null;
}

function describeForecastSky(sky: Sky, rainChance: number | null) {
  const message = skyMessages[sky];
  const isDoubtful =
    rainChance !== null && message.isWet !== Math.round(rainChance) >= RAIN_LIKELY_PERCENT;
  return isDoubtful && canBeCalledPossibleRain.has(sky)
    ? { headline: "Rain is possible", tip: "Pack a light raincoat, just in case." }
    : message;
}

export function openingWeatherWords(
  weather: TripDayWeather,
  now: Instant,
): { headline: string; tip: string } {
  const day = nameDay(weather.day, now);
  if (weather.kind === "checking") return { headline: `Checking the weather for ${day}`, tip: "" };
  if (weather.kind !== "forecast")
    return {
      headline: `No forecast for ${day} right now`,
      tip: weather.kind === "usual" ? "This is what is usual for the month." : "",
    };
  const { headline, tip } = describeForecastSky(weather.sky, weather.rainChance);
  const temperatureTip = describeTemperature(weather.highC, weather.lowC);
  return {
    headline: `${headline} ${day}`,
    tip: temperatureTip ? `${tip} ${temperatureTip}` : tip,
  };
}
