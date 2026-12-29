import { describe, expect, it } from "vitest";
import { usualWeatherOn } from "../data/usual-weather.ts";
import { parseForecast, weatherForTrip } from "./daily-forecast.ts";

const NOW = Date.UTC(2030, 0, 5, 12);
const now = new Date(NOW).toISOString();
const response = (changes: object = {}) => ({
  daily: {
    time: ["2030-01-05", "2030-01-06", "2030-01-13"],
    weather_code: [61, 0, 3],
    temperature_2m_max: [7.4, 9, 5],
    temperature_2m_min: [-0.4, 3, 1],
    precipitation_probability_max: [80, 0, null],
    ...changes,
  },
});
const oneDay = (day: string) => ({ first: day, last: day });

describe("reading the daily forecast", () => {
  it("keeps each day's sky, temperatures and rain chance, and an unknown chance as unknown", () => {
    const forecast = parseForecast(response(), NOW);
    if (forecast.status !== "known") throw new Error("Expected a forecast");
    expect([...forecast.byDay]).toEqual([
      ["2030-01-05", { sky: "rain", highC: 7.4, lowC: -0.4, rainChance: 80 }],
      ["2030-01-06", { sky: "clear", highC: 9, lowC: 3, rainChance: 0 }],
      ["2030-01-13", { sky: "cloudy", highC: 5, lowC: 1, rainChance: null }],
    ]);
  });

  it.each([
    ["a missing high", { temperature_2m_max: [null, 9, 5] }],
    ["a missing low", { temperature_2m_min: [null, 3, 1] }],
    ["a missing sky", { weather_code: [null, 0, 3] }],
    ["a sky we do not know", { weather_code: [42, 0, 3] }],
  ])("leaves out a day with %s", (_, changes) => {
    const forecast = parseForecast(response(changes), NOW);
    expect(forecast.status === "known" && [...forecast.byDay.keys()]).toEqual([
      "2030-01-06",
      "2030-01-13",
    ]);
  });

  it.each([
    ["an error", { error: true, reason: "Limit" }],
    ["no days", response({ time: [] })],
  ])("calls %s unknown", (_, body) => {
    expect(parseForecast(body, NOW)).toEqual({ status: "unknown" });
  });
});

describe("the weather for each trip day", () => {
  const forecast = parseForecast(response(), NOW);

  it("uses the forecast where there is one, and the usual weather after that", () => {
    const { days, isMissingForecast } = weatherForTrip(
      { first: "2030-01-04", last: "2030-01-07" },
      forecast,
      now,
    );
    expect(days.map(({ day, kind }) => [day, kind])).toEqual([
      ["2030-01-04", "passed"],
      ["2030-01-05", "forecast"],
      ["2030-01-06", "forecast"],
      ["2030-01-07", "usual"],
    ]);
    expect(isMissingForecast).toBe(false);
  });

  it("marks a forecast more than a week ahead as early", () => {
    const isEarly = (day: string) =>
      weatherForTrip(oneDay(day), forecast, now).days.map(
        (d) => d.kind === "forecast" && d.isEarly,
      );
    expect(isEarly("2030-01-06")).toEqual([false]);
    expect(isEarly("2030-01-13")).toEqual([true]);
  });

  it("counts days in Paris, where a new day starts before it does in UTC", () => {
    const lateEvening = "2030-01-05T23:30:00Z";
    expect(weatherForTrip(oneDay("2030-01-05"), forecast, lateEvening).days[0]?.kind).toBe(
      "passed",
    );
  });

  it("waits only for days a forecast can reach", () => {
    const kind = (day: string) =>
      weatherForTrip(oneDay(day), { status: "checking" }, now).days[0]?.kind;
    expect(kind("2030-01-20")).toBe("checking");
    expect(kind("2030-01-21")).toBe("usual");
  });

  it("says a forecast is missing only when one was due", () => {
    const failed = (day: string) => weatherForTrip(oneDay(day), { status: "unknown" }, now);
    expect(failed("2030-01-06")).toMatchObject({
      days: [{ kind: "usual" }],
      isMissingForecast: true,
    });
    expect(failed("2030-07-06").isMissingForecast).toBe(false);
  });
});

it("knows the usual weather for a month", () => {
  expect(usualWeatherOn("2030-07-06")).toEqual({ highC: 25.6, lowC: 14.6, rainyDaysInTen: 3 });
  expect(usualWeatherOn("2030-12-31")).toEqual({ highC: 8, lowC: 2.9, rainyDaysInTen: 4 });
});
