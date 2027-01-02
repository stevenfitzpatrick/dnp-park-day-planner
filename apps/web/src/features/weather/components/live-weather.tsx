import { formatParisTime } from "@planner/planning-engine";
import { CloudOff } from "lucide-react";
import { useSyncExternalStore } from "react";
import { DetailsPopover } from "@/shared/components/ui/popover.tsx";
import { describeSky, resortWeather, type Weather } from "../state/weather.ts";
import { WeatherIcon } from "./weather-icon.tsx";

export function LiveWeather() {
  const weather = useSyncExternalStore(resortWeather.subscribe, resortWeather.current);
  return (
    <div className="grid min-w-0 justify-items-end text-sm *:[grid-area:1/1]">
      <span
        aria-hidden="true"
        className="invisible hidden pl-[38px] whitespace-nowrap font-bold desk:block beside-panel:hidden"
      >
        {describeSky("partly-cloudy", true)}
      </span>
      <div className="flex justify-end desk:w-0 desk:min-w-full beside-panel:w-auto beside-panel:min-w-0">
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
  const { sky, isDay, temperatureC, measuredAt } = weather;
  const words = describeSky(sky, isDay);
  return (
    <DetailsPopover
      title="Weather at the resort"
      align="end"
      triggerClass="arrives flex min-h-[44px] items-center -mx-1 gap-1.5 rounded-full px-1 text-left press-on-fill focus-visible:outline-sun"
      trigger={
        <>
          <WeatherIcon sky={sky} isDay={isDay} />
          <span>
            <span className="sr-only">Live resort weather: </span>
            <strong className="block text-balance leading-tight">
              {Math.round(temperatureC)}°C <span className="beside-panel:sr-only">{words}</span>
            </strong>
          </span>
        </>
      }
    >
      <p className="font-bold text-xl first-letter:uppercase">
        {Math.round(temperatureC)}°C, {words}
      </p>
      <p className="text-muted text-sm">
        Measured at {formatParisTime(new Date(measuredAt).toISOString())}, Paris time.
      </p>
      <a
        href="https://open-meteo.com/"
        className="-mx-2 inline-flex min-h-[44px] items-center rounded-lg px-2 text-accent underline underline-offset-4"
      >
        Weather data by Open-Meteo.com
      </a>
    </DetailsPopover>
  );
}
