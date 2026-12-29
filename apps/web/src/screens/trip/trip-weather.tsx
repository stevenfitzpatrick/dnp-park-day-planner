import { formatDay } from "@planner/planning-engine";
import { CalendarDays, Info } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { useCurrentTime } from "../../state/clock.ts";
import { resortForecast, type TripDayWeather, weatherForTrip } from "../../state/daily-forecast.ts";
import type { TripDates } from "../../state/trip.ts";
import { describeSky } from "../../state/weather.ts";
import { DetailsPopover } from "../../ui/controls.tsx";
import { Section } from "../../ui/layout.tsx";
import { WeatherIcon } from "../../ui/weather-icon.tsx";

const monthName = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long" });
const sourceLink = "inline-flex min-h-[44px] items-center text-accent underline underline-offset-4";

export function TripWeather({ dates }: { dates: TripDates }) {
  const forecast = useSyncExternalStore(resortForecast.subscribe, resortForecast.current);
  const { days, isMissingForecast } = weatherForTrip(dates, forecast, useCurrentTime());
  return (
    <Section title="Weather" action={<AboutTheWeather />}>
      <ul className="desk:grid desk:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] desk:gap-3">
        {days.map((weather) => (
          <DayRow key={weather.day} weather={weather} />
        ))}
      </ul>
      <div className="mt-2 grid text-muted text-sm *:[grid-area:1/1]">
        <p className={isMissingForecast ? "invisible" : ""}>
          Forecasts reach about two weeks ahead. Later days show what is usual for the month.
        </p>
        <p role="status" className={isMissingForecast ? "" : "invisible"}>
          {isMissingForecast &&
            "The forecast can't be reached right now, so this is what is usual for the month."}
        </p>
      </div>
    </Section>
  );
}

function DayRow({ weather }: { weather: TripDayWeather }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 border-line border-t py-2.5 first:border-t-0 desk:flex-col desk:justify-start desk:gap-2 desk:rounded-2xl desk:border-t-0 desk:bg-paper desk:p-4 desk:text-center">
      <div className="flex items-center gap-3 desk:flex-col desk:gap-2">
        <span className="grid size-[44px] shrink-0 place-items-center rounded-full bg-night text-white desk:order-1">
          {weather.kind === "forecast" ? (
            <WeatherIcon sky={weather.sky} isDay />
          ) : (
            <CalendarDays aria-hidden="true" size={22} />
          )}
        </span>
        <div className="desk:contents">
          <p className="font-semibold">{formatDay(weather.day)}</p>
          <p className="text-muted text-sm desk:order-2">{summary(weather)}</p>
        </div>
      </div>
      <div className="ml-auto text-right desk:ml-0 desk:text-center">
        <Figures weather={weather} />
      </div>
    </li>
  );
}

function summary(weather: TripDayWeather): string {
  switch (weather.kind) {
    case "forecast": {
      const words = describeSky(weather.sky, true);
      return weather.isEarly ? `Early: ${words}` : words.charAt(0).toUpperCase() + words.slice(1);
    }
    case "usual":
      return `Usual for ${monthName.format(Date.parse(weather.day))}`;
    case "checking":
      return "Checking forecast";
    case "passed":
      return "Passed";
    case "unknown":
      return "Weather unknown";
  }
}

function Figures({ weather }: { weather: TripDayWeather }): ReactNode {
  if (weather.kind !== "forecast" && weather.kind !== "usual")
    return (
      <div aria-hidden="true">
        <p>&nbsp;</p>
        <p className="text-sm">&nbsp;</p>
      </div>
    );
  return (
    <>
      <p>
        <span className="sr-only">High </span>
        <strong>{Math.round(weather.highC)}°</strong>
        <span className="sr-only">, low </span>
        <span className="ml-2 text-muted">{Math.round(weather.lowC)}°</span>
      </p>
      <p className="text-muted text-sm">
        {weather.kind === "usual"
          ? `Rain ${weather.rainyDaysInTen} days in 10`
          : weather.rainChance === null
            ? "Rain chance unknown"
            : `${Math.round(weather.rainChance)}% chance of rain`}
      </p>
    </>
  );
}

function AboutTheWeather() {
  return (
    <DetailsPopover
      title="About this weather"
      align="end"
      triggerClass="grid size-[44px] place-items-center rounded-full text-accent hover:bg-paper"
      trigger={
        <>
          <Info aria-hidden="true" size={20} />
          <span className="sr-only">About this weather</span>
        </>
      }
    >
      <div className="space-y-2">
        <p>
          It covers the area around the resort. A forecast more than a week ahead is marked early,
          because it can still change a lot.
        </p>
        <p>
          Usual weather is the average for the month from 1993 to 2020. A rainy day there means at
          least 1&nbsp;mm of rain.
        </p>
        <div className="grid justify-items-start">
          <a href="https://open-meteo.com/" className={sourceLink}>
            Weather data by Open-Meteo.com
          </a>
          <a href="https://www.data.gouv.fr/datasets/fiches-climatologiques" className={sourceLink}>
            Averages from Météo-France
          </a>
        </div>
      </div>
    </DetailsPopover>
  );
}
