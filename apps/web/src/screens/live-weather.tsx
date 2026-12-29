import { CloudOff } from "lucide-react";
import { useSyncExternalStore } from "react";
import { resortWeather, type Sky } from "../state/weather.ts";
import { WeatherIcon } from "../ui/weather-icon.tsx";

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

export function LiveWeather() {
  const weather = useSyncExternalStore(resortWeather.subscribe, resortWeather.current);
  if (weather.status !== "known")
    return (
      <span className="flex min-h-[44px] items-center gap-1.5 text-xs desk:-my-1 desk:text-sm">
        <CloudOff aria-hidden="true" size={20} />
        {weather.status === "checking" ? "Checking weather" : "Weather unknown"}
      </span>
    );
  const { sky, isDay, temperatureC } = weather;
  return (
    <a
      href="https://open-meteo.com/"
      className="flex min-h-[44px] items-center gap-1.5 text-xs focus-visible:outline-sun desk:-my-1 desk:text-sm"
    >
      <WeatherIcon sky={sky} isDay={isDay} />
      <span className="desk:flex desk:flex-wrap desk:gap-x-2">
        <span className="block">
          Live: <span className="sr-only">resort weather </span>
          <strong className="tabular-nums">
            {Math.round(temperatureC)}°C {sky === "clear" && isDay ? "sunny" : skyWords[sky]}
          </strong>
        </span>{" "}
        <span className="block underline underline-offset-2">
          <span className="sr-only">Weather data by </span>Open-Meteo.com
        </span>
      </span>
    </a>
  );
}
