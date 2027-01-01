import { describe, expect, it } from "vitest";
import type { ParkState } from "@/services/themeparks/park-hours.ts";
import type { TripDayWeather } from "../state/daily-forecast.ts";
import { openingDay, openingWeatherWords } from "./opening-weather.ts";

const EVENING = "2030-01-05T21:30:00Z";
const asleepUntil = (opensAt: string | null): ParkState => ({
  park: { id: "park", name: "Example Park" },
  mood: "sleeping",
  opensAt,
});
const forecast = (
  changes: Partial<Extract<TripDayWeather, { kind: "forecast" }>> = {},
): TripDayWeather => ({
  day: "2030-01-06",
  kind: "forecast",
  isEarly: false,
  sky: "rain",
  highC: 15,
  lowC: 10,
  rainChance: 80,
  ...changes,
});
const words = (changes: Parameters<typeof forecast>[0], now = EVENING) =>
  openingWeatherWords(forecast(changes), now);

describe("the next opening day", () => {
  it("is the first day either park opens, counted in Paris", () => {
    const parks = [asleepUntil("2030-01-07T08:30:00Z"), asleepUntil("2030-01-05T23:30:00Z")];
    expect(openingDay(parks)).toBe("2030-01-06");
    expect(openingDay(parks.toReversed())).toBe("2030-01-06");
  });

  it("uses the park that has a time, and is unknown when neither has", () => {
    expect(openingDay([asleepUntil(null), asleepUntil("2030-01-06T08:30:00Z")])).toBe("2030-01-06");
    expect(openingDay([asleepUntil(null)])).toBeNull();
  });
});

describe("the words for the next opening's weather", () => {
  it.each([
    ["tomorrow", EVENING],
    ["today", "2030-01-05T23:30:00Z"],
    ["Sun 6 January", "2030-01-04T12:00:00Z"],
  ])("calls the day %s", (day, now) => {
    expect(words({}, now).headline).toBe(`Rain ${day}`);
  });

  it.each([
    ["rain", 80, "Rain tomorrow"],
    ["rain", 40, "Rain tomorrow"],
    ["rain", null, "Rain tomorrow"],
    ["rain", 39, "Rain is possible tomorrow"],
    ["cloudy", 39, "Cloudy tomorrow"],
    ["cloudy", 40, "Rain is possible tomorrow"],
    ["clear", null, "Sunshine tomorrow"],
    ["snow", 10, "Snow tomorrow"],
    ["thunder", 10, "Thunderstorms tomorrow"],
  ] as const)("describes %s with a %s%% chance of rain", (sky, rainChance, headline) => {
    expect(words({ sky, rainChance }).headline).toBe(headline);
  });

  it.each([
    [27, 18, "Pack raincoats and spare socks. Bring sun cream and plenty of water."],
    [26, 8, "Pack raincoats and spare socks."],
    [15, 7, "Pack raincoats and spare socks. Bring a warm layer for the start and end of the day."],
    [8.4, 2, "Pack raincoats and spare socks. Wrap up warm, with hats and gloves."],
  ])("gives a tip for a high of %s and a low of %s", (highC, lowC, tip) => {
    expect(words({ highC, lowC }).tip).toBe(tip);
  });

  it("says when it is still checking and when there is no forecast", () => {
    const day = "2030-01-06";
    expect(openingWeatherWords({ day, kind: "checking" }, EVENING).headline).toBe(
      "Checking the weather for tomorrow",
    );
    expect(
      openingWeatherWords({ day, kind: "usual", highC: 7, lowC: 2, rainyDaysInTen: 4 }, EVENING),
    ).toEqual({
      headline: "No forecast for tomorrow right now",
      tip: "This is what is usual for the month.",
    });
  });
});
