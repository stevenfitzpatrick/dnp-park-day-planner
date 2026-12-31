import { describe, expect, it } from "vitest";
import { nextPerformance, performancesLeftToday } from "./performances.ts";
import { parseResort } from "./resort-live.ts";

const NOW = "2030-01-05T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const show = (name: string, times: string[], changes: object = {}) => ({
  entityType: "SHOW",
  name,
  externalId: "P1GS01",
  parkId: "dae968d5-630d-4719-8b06-3d107e944401",
  status: "OPERATING",
  showtimes: times.map((time) => ({ startTime: `2030-01-05T${time}:00+01:00` })),
  ...changes,
});
const next = (kind: "parade" | "show", liveData: object[], now = NOW) =>
  nextPerformance(parseResort({ liveData }, NOW_MS), kind, now);

describe("the next parade and show", () => {
  const day = [
    show("Example Musical", ["12:00", "15:00"]),
    show("Example Parade", ["17:45", "13:30"]),
    show("Example Princess Cavalcade", ["14:00"], { parkId: "somewhere-new" }),
  ];

  it("finds the soonest of each, in UTC", () => {
    expect(next("parade", day)).toEqual({
      status: "known",
      startsInMinutes: 30,
      performance: {
        code: "P1GS01",
        kind: "parade",
        name: "Example Parade",
        park: "Disneyland Park",
        startsAt: "2030-01-05T12:30:00.000Z",
        durationMinutes: null,
      },
    });
    expect(next("show", day)).toMatchObject({
      startsInMinutes: 120,
      performance: { name: "Example Musical" },
    });
  });

  it.each([
    ["a real end", "13:50", 20],
    ["an end that repeats the start", "13:30", null],
    ["an end before the start", "13:00", null],
  ])("reads a show's length from %s", (_, end, durationMinutes) => {
    const startTime = "2030-01-05T13:30:00+01:00";
    const showtimes = [{ startTime, endTime: `2030-01-05T${end}:00+01:00` }];
    expect(next("parade", [show("Example Parade", [], { showtimes })])).toMatchObject({
      performance: { durationMinutes },
    });
  });

  it("moves on once one starts, and leaves an unfamiliar park out", () => {
    expect(next("parade", day, "2030-01-05T12:30:00.000Z")).toMatchObject({
      performance: { name: "Example Princess Cavalcade", park: null },
    });
  });

  it("says when none are left today", () => {
    expect(next("show", day, "2030-01-05T14:00:00.000Z")).toEqual({ status: "none-left" });
  });

  it("keeps fireworks apart from shows, whichever park they are in", () => {
    const nights = [
      show("Night Spectacular", ["22:00"], { externalId: "P1GS99" }),
      show("Lake Spectacular", ["21:50"], { externalId: "P2DS00" }),
      show("New Year Fireworks", ["23:59"], { externalId: "P1GS00" }),
    ];
    const live = parseResort({ liveData: [...day, ...nights] }, NOW_MS);
    const names = (now: string) =>
      performancesLeftToday(live, "fireworks", now).map(({ name }) => name);
    expect(names(NOW)).toEqual(["Lake Spectacular", "Night Spectacular", "New Year Fireworks"]);
    expect(names("2030-01-05T20:50:00.000Z")).toEqual(["Night Spectacular", "New Year Fireworks"]);
    expect(next("show", nights)).toEqual({ status: "none-left" });
  });

  it("does not offer meets, viewing areas or anything that is not running", () => {
    const others = [
      show("Meet Someone", ["13:10"], { externalId: "P1MG05" }),
      show("Reserved viewing area", ["13:10"], { externalId: "P2RV00" }),
      show("Cancelled Musical", ["13:10"], { status: "CLOSED" }),
      { entityType: "ATTRACTION", name: "Example Ride" },
    ];
    expect(next("show", [...day, ...others])).toMatchObject({
      performance: { name: "Example Musical" },
    });
  });

  it.each([
    ["the feed lists no times", [show("Example Musical", [], { showtimes: null })]],
    ["the only times are for another day", day, "2030-01-06T12:00:00.000Z"],
    ["a time makes no sense", [show("Example", [], { showtimes: [{ startTime: "soon" }] })]],
  ])("is unknown when %s", (_, liveData, now = NOW) => {
    expect(next("show", liveData, now)).toEqual({ status: "unknown" });
  });

  it("is unknown when the answer is an error message", () => {
    expect(parseResort({ error: "Limit" }, NOW_MS)).toEqual({ status: "unknown" });
  });
});
