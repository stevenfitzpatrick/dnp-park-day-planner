import { describe, expect, it } from "vitest";
import {
  describeOpening,
  isBeforeTodaysOpening,
  parseParkHours,
  resortState,
} from "./park-hours.ts";
import { parseResort } from "./resort-live.ts";

const DISNEYLAND = "dae968d5-630d-4719-8b06-3d107e944401";
const ADVENTURE = "ca888437-ebb4-4d50-aed2-d227f7096968";

const paris = (date: string, time: string) => new Date(`${date}T${time}:00+01:00`).toISOString();
const entry = (type: string, opens: string, closes: string) => ({
  type,
  openingTime: `${opens}:00+01:00`,
  closingTime: `${closes}:00+01:00`,
});
const day = (date: string, opens = "09:30", closes = "21:00") => [
  entry("EXTRA_HOURS", `${date}T08:30`, `${date}T09:30`),
  entry("OPERATING", `${date}T${opens}`, `${date}T${closes}`),
];
const usual = [...day("2030-01-05"), ...day("2030-01-06")];

const stateAt = (
  now: string,
  {
    disneyland = usual,
    adventure = usual,
    rideStatus = "",
    waitTime = 10,
  }: Partial<{
    disneyland: object[];
    adventure: object[];
    rideStatus: string;
    waitTime: number | null;
  }> = {},
) => {
  const ms = Date.parse(now);
  const hours = parseParkHours(
    {
      parks: [
        { id: DISNEYLAND, schedule: disneyland },
        { id: ADVENTURE, schedule: adventure },
      ],
    },
    ms,
  );
  const rides = [DISNEYLAND, ADVENTURE].map((parkId) => ({
    entityType: "ATTRACTION",
    id: `ride-${parkId}`,
    name: "Example Ride",
    parkId,
    status: rideStatus,
    queue: { STANDBY: { waitTime: rideStatus === "OPERATING" ? waitTime : null } },
  }));
  const live = rideStatus ? parseResort({ liveData: rides }, ms) : ({ status: "unknown" } as const);
  return resortState(hours, live, now);
};
const at = (time: string, date = "2030-01-05") => paris(date, time);
const NORMAL = { status: "normal", notices: [] };

describe("whether the parks are sleeping", () => {
  it.each([
    ["08:29", "sleeping"],
    ["08:30", "opening-soon"],
    ["09:29", "opening-soon"],
    ["20:00", "closing-soon"],
    ["20:59", "closing-soon"],
    ["21:00", "sleeping"],
    ["23:59", "sleeping"],
  ])("at %s both parks are %s", (time, mood) => {
    expect(stateAt(at(time))).toMatchObject({ status: "closed", mood });
  });

  it.each(["09:30", "19:59"])("is a normal day at %s", (time) => {
    expect(stateAt(at(time))).toEqual(NORMAL);
  });

  it("counts early entry as opening soon, however long it is", () => {
    const early = [
      entry("EXTRA_HOURS", "2030-01-05T08:00", "2030-01-05T09:30"),
      entry("OPERATING", "2030-01-05T09:30", "2030-01-05T21:00"),
    ];
    expect(stateAt(at("08:10"), { disneyland: early, adventure: early })).toMatchObject({
      mood: "opening-soon",
      parks: [{ earlyEntryNow: true }, { earlyEntryNow: true }],
    });
  });

  it("only gives a notice while one park is open", () => {
    const short = day("2030-01-05", "09:30", "18:00");
    expect(stateAt(at("17:30"), { adventure: short })).toMatchObject({
      status: "normal",
      notices: [{ mood: "open" }, { mood: "closing-soon" }],
    });
    expect(stateAt(at("19:00"), { adventure: short })).toMatchObject({
      status: "normal",
      notices: [{ mood: "open" }, { mood: "sleeping", opensAt: null }],
    });
    expect(stateAt(at("20:30"), { adventure: short })).toMatchObject({
      status: "closed",
      mood: "closing-soon",
    });
  });

  it("stays open past midnight on a late night", () => {
    const late = [entry("OPERATING", "2030-01-05T09:00", "2030-01-06T01:00"), ...day("2030-01-06")];
    const parks = { disneyland: late, adventure: late };
    expect(stateAt(at("23:00"), parks)).toEqual(NORMAL);
    expect(stateAt(at("00:30", "2030-01-06"), parks)).toMatchObject({ mood: "closing-soon" });
    expect(stateAt(at("01:00", "2030-01-06"), parks)).toMatchObject({ mood: "sleeping" });
  });

  it("checks the rides when last night has dropped out of the feed", () => {
    const today = { disneyland: day("2030-01-06"), adventure: day("2030-01-06") };
    const night = at("00:30", "2030-01-06");
    expect(stateAt(night, { ...today, rideStatus: "OPERATING" })).toEqual(NORMAL);
    expect(stateAt(night, today)).toEqual(NORMAL);
    expect(stateAt(night, { ...today, rideStatus: "OPERATING", waitTime: null })).toMatchObject({
      mood: "sleeping",
    });
    expect(stateAt(night, { ...today, rideStatus: "CLOSED" })).toMatchObject({ mood: "sleeping" });
    expect(stateAt(at("04:00", "2030-01-06"), today)).toMatchObject({ mood: "sleeping" });
  });

  it("never calls a park with unknown hours closed", () => {
    expect(stateAt(at("23:00"), { disneyland: [], adventure: [] })).toEqual(NORMAL);
    const tomorrow = day("2030-01-06");
    expect(stateAt(at("12:00"), { disneyland: tomorrow, adventure: tomorrow })).toEqual(NORMAL);
    expect(stateAt(at("23:00"), { adventure: [] })).toMatchObject({
      status: "normal",
      notices: [{ mood: "sleeping" }],
    });
    expect(parseParkHours({ parks: "none" }, 0)).toEqual({ status: "unknown" });
  });
});

describe("the next opening in words", () => {
  const night = at("22:00");
  it.each([
    [at("23:00"), "Opens at 23:00"],
    [at("09:30", "2030-01-06"), "Opens tomorrow at 09:30"],
    [at("09:30", "2030-01-08"), "Opens Tue 8 January at 09:30"],
    [null, "Next opening time unknown"],
  ])("%s is %s", (opensAt, words) => {
    expect(describeOpening(opensAt, night)).toBe(words);
  });
});

describe("whether today's opening is still ahead", () => {
  const hours = parseParkHours(
    {
      parks: [
        { id: DISNEYLAND, schedule: day("2030-01-05") },
        { id: ADVENTURE, schedule: day("2030-01-05", "10:00") },
      ],
    },
    0,
  );

  it.each([
    [at("00:10"), true],
    [at("09:00"), true],
    [at("09:30"), false],
    [at("22:00"), false],
    [at("08:00", "2030-01-06"), false],
  ])("at %s is %s", (now, ahead) => {
    expect(isBeforeTodaysOpening(hours, now)).toBe(ahead);
  });

  it("is not claimed when the hours are unknown", () => {
    expect(isBeforeTodaysOpening({ status: "unknown" }, at("07:00"))).toBe(false);
  });
});
