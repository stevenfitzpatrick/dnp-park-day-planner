import { CloudOff } from "lucide-react";
import { useSyncExternalStore } from "react";
import { resortWeather, type Sky, type Weather } from "../state/weather.ts";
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
  return (
    <div className="grid min-w-0 justify-items-end text-sm *:[grid-area:1/1]">
      <span
        aria-hidden="true"
        className="invisible hidden pl-[38px] whitespace-nowrap font-bold desk:block"
      >
        {skyWords["partly-cloudy"]}
      </span>
      <div className="flex justify-end desk:w-0 desk:min-w-full">
        <Reading weather={weather} />
      </div>
    </div>
  );
}

function Reading({ weather }: { weather: Weather }) {
  if (weather.status === "checking")
    return (
      <span className="flex min-h-[44px] items-center">
        <span className="h-[24px] w-[96px] rounded-full bg-white/12" />
        <span className="sr-only">Checking weather</span>
      </span>
    );
  if (weather.status === "unknown")
    return (
      <span className="arrives flex min-h-[44px] items-center gap-1.5">
        <CloudOff aria-hidden="true" size={20} />
        <span className="leading-tight desk:w-min">Weather unknown</span>
      </span>
    );
  const { sky, isDay, temperatureC } = weather;
  return (
    <a
      href="https://open-meteo.com/"
      className="arrives flex min-h-[44px] items-center gap-1.5 focus-visible:outline-sun"
    >
      <WeatherIcon sky={sky} isDay={isDay} />
      <span>
        <span className="sr-only">Live resort weather: </span>
        <strong className="block text-balance leading-tight">
          {Math.round(temperatureC)}°C {sky === "clear" && isDay ? "sunny" : skyWords[sky]}
        </strong>
        <span className="sr-only">. Weather data by Open-Meteo.com</span>
      </span>
    </a>
  );
}
