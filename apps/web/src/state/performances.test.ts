import { describe, expect, it } from "vitest";
import { nextPerformance } from "./performances.ts";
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
        kind: "parade",
        name: "Example Parade",
        park: "Disneyland Park",
        startsAt: "2030-01-05T12:30:00.000Z",
      },
    });
    expect(next("show", day)).toMatchObject({
      startsInMinutes: 120,
      performance: { name: "Example Musical" },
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
