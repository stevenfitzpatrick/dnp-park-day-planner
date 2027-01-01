import { describe, expect, it } from "vitest";
import { MAIN_STREET_VEHICLES_ID } from "@/services/themeparks/catalog/ride-feed.ts";
import {
  askForEarlyRideHours,
  parseEarlyRideHours,
} from "@/services/themeparks/early-ride-hours.ts";
import { parseParkHours } from "@/services/themeparks/park-hours.ts";
import { queuesNow } from "@/services/themeparks/queues.ts";
import { parseResort } from "@/services/themeparks/resort-live.ts";
import { extraMagicTime, plannedRides, ridesNow } from "./extra-magic-time.ts";

const DISNEYLAND = "dae968d5-630d-4719-8b06-3d107e944401";
const ADVENTURE = "ca888437-ebb4-4d50-aed2-d227f7096968";
const at = (time: string) => new Date(`2030-01-05T${time}:00+01:00`).toISOString();
const entry = (type: string, opens: string, closes: string) => ({
  type,
  openingTime: at(opens),
  closingTime: at(closes),
});
const early = (opens = "08:00", closes = "09:00") => [
  entry("EXTRA_HOURS", opens, closes),
  entry("OPERATING", closes, "21:00"),
];
const timeAt = (now: string, disneyland: object[] = early(), adventure: object[] = early()) =>
  extraMagicTime(
    parseParkHours(
      {
        parks: [
          { id: DISNEYLAND, schedule: disneyland },
          { id: ADVENTURE, schedule: adventure },
        ],
      },
      0,
    ),
    at(now),
  );

describe("when Extra Magic Time is", () => {
  it.each([
    ["06:59", undefined],
    ["07:00", "soon"],
    ["07:59", "soon"],
    ["08:00", "on"],
    ["08:59", "on"],
    ["09:00", undefined],
  ])("at %s it is %s", (now, phase) => {
    expect(timeAt(now)?.phase).toBe(phase);
  });

  it("is only claimed when the feed lists it", () => {
    const usual = [entry("OPERATING", "09:00", "21:00")];
    expect(timeAt("08:30", usual, usual)).toBeNull();
    expect(timeAt("08:30", usual)?.sessions.map(({ park }) => park.id)).toEqual([
      "adventure-world",
    ]);
    expect(extraMagicTime({ status: "unknown" }, at("08:30"))).toBeNull();
  });

  it("keeps each park's own times when they differ", () => {
    expect(timeAt("08:10", early(), early("08:30", "09:30"))).toMatchObject({
      phase: "on",
      endsAt: at("09:00"),
      opensToAllAt: at("09:00"),
      sessions: [{ hasStarted: true }, { hasStarted: false }],
    });
    expect(timeAt("08:40", early(), early("08:30", "09:30"))).toMatchObject({
      startsAt: at("08:00"),
      endsAt: at("09:30"),
      opensToAllAt: null,
    });
  });
});

const child = (id: string, parentId = DISNEYLAND, entityType = "ATTRACTION") => ({
  id,
  name: `Ride ${id}`,
  entityType,
  parentId,
});
const schedules: Record<string, object[]> = {
  early: [entry("OPERATING", "08:00", "21:00")],
  slow: [entry("OPERATING", "08:00", "21:00")],
  later: [entry("OPERATING", "08:30", "21:00")],
  usual: [entry("OPERATING", "09:00", "21:00")],
  "other-park": [entry("OPERATING", "08:00", "21:00")],
  [MAIN_STREET_VEHICLES_ID]: [entry("OPERATING", "08:00", "15:00")],
};
const feed = (asked: string[] = [], failing = ["broken"]) => {
  const ids = [...Object.keys(schedules), "broken"];
  return async (url: string) => {
    if (url.endsWith("/children"))
      return {
        children: [
          ...ids.map((id) => child(id, id === "other-park" ? ADVENTURE : DISNEYLAND)),
          child("a-show", DISNEYLAND, "SHOW"),
        ],
      };
    const id = url.split("/").at(-2) ?? "";
    asked.push(id);
    if (failing.includes(id)) throw new Error("Not found");
    return { schedule: schedules[id] ?? [] };
  };
};
const morning = Date.parse(at("07:30"));
const hours = async (ask = feed(), now = morning) =>
  parseEarlyRideHours(await askForEarlyRideHours(ask, now), now);
const queues = (rides: [id: string, status: string, wait?: number][]) => {
  const now = Date.parse(at("08:20"));
  const live = parseResort(
    {
      liveData: rides.map(([id, status, waitTime]) => ({
        ...child(id),
        parkId: DISNEYLAND,
        status,
        queue: waitTime === undefined ? null : { STANDBY: { waitTime } },
      })),
    },
    now,
  );
  return queuesNow(live, now);
};
const disneylandAt = (now: string) => {
  const session = timeAt(now)?.sessions[0];
  if (!session) throw new Error("Expected Extra Magic Time");
  return session;
};

describe("rides during Extra Magic Time", () => {
  it("plans the rides whose own hours start early, and names any it could not check", async () => {
    const known = await hours();
    expect(plannedRides(disneylandAt("07:30"), known, { status: "unknown" })).toEqual([
      { id: "early", name: "Ride early", opensAt: at("08:00") },
      { id: "later", name: "Ride later", opensAt: at("08:30") },
      { id: "slow", name: "Ride slow", opensAt: at("08:00") },
    ]);
    expect(known).toMatchObject({ missingNames: ["Ride broken"] });
  });

  it("leaves out a planned ride that is being refurbished", async () => {
    const planned = plannedRides(
      disneylandAt("07:30"),
      await hours(),
      queues([["slow", "REFURBISHMENT"]]),
    );
    expect(planned.map(({ id }) => id)).toEqual(["early", "later"]);
  });

  it("then trusts the live queues, shortest first, and adds rides open without a listing", async () => {
    const rides = ridesNow(
      disneylandAt("08:20"),
      await hours(),
      queues([
        ["early", "OPERATING", 25],
        ["slow", "DOWN"],
        ["usual", "OPERATING", 5],
        [MAIN_STREET_VEHICLES_ID, "OPERATING", 0],
      ]),
    );
    expect(rides.map(({ id, status, waitMinutes }) => [id, status, waitMinutes])).toEqual([
      ["usual", "open", 5],
      ["early", "open", 25],
      ["later", "unknown", null],
      ["slow", "down", null],
    ]);
  });

  it("never calls a ride open without live queues", async () => {
    const rides = ridesNow(disneylandAt("08:20"), await hours(), { status: "unknown" });
    expect(new Set(rides.map(({ status }) => status))).toEqual(new Set(["unknown"]));
  });

  it("is unknown when no ride's hours could be read", () => {
    expect(parseEarlyRideHours([], 0)).toEqual({ status: "unknown" });
  });
});

describe("asking for each ride's hours", () => {
  const later = Date.parse(at("08:20"));
  const nextDay = morning + 24 * 60 * 60_000;

  it("asks once a day, then only for rides it could not check", async () => {
    const first: string[] = [];
    const known = await hours(feed(first));
    expect(first).toHaveLength(6);

    const second: string[] = [];
    expect(await hours(feed(second), later)).toEqual({ ...known, measuredAt: later });
    expect(second).toEqual(["broken"]);

    const third: string[] = [];
    expect(await hours(feed(third, []), later)).toMatchObject({ missingNames: [] });
    expect(third).toEqual(["broken"]);

    const fourth: string[] = [];
    await hours(feed(fourth), later);
    expect(fourth).toEqual([]);
  });

  it("asks for every ride again on another day", async () => {
    await hours();
    const asked: string[] = [];
    await hours(feed(asked), nextDay);
    expect(asked).toHaveLength(6);
  });

  it("asks again when what was kept cannot be read", async () => {
    await hours();
    const [key = ""] = Object.keys(localStorage);
    localStorage.setItem(key, JSON.stringify({ day: "2030-01-05", periods: { early: "soon" } }));
    const asked: string[] = [];
    await hours(feed(asked));
    expect(asked).toHaveLength(6);
  });
});
