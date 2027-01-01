import { describe, expect, it } from "vitest";
import type { Queue, QueuesNow } from "@/services/themeparks/queues.ts";
import { parseRideHours } from "@/services/themeparks/ride-hours.ts";
import { closuresWorthKnowing, isOutsidePlannedHours } from "./use-closures.ts";

const PARK = "disneyland-park";
const BIG_THUNDER = "852d957c-382e-4afb-bb74-70c9a79055df";
const PETER_PAN = "7c5b2c2d-1082-4e5c-b155-dc492db16e6e";
const TEA_CUPS = "bcc5567f-f00b-4a7d-8ee6-526cc8d3d5de";
const at = (time: string) => new Date(`${time}:00+01:00`).toISOString();
const NOW = at("2030-01-15T12:00");

const ride = (id: string, status: Queue["status"], since: string | null, parkId = PARK): Queue => ({
  id,
  name: id,
  parkId,
  status,
  waitMinutes: null,
  premierAccess: null,
  singleRider: null,
  statusSince: since === null ? null : Date.parse(at(since)),
});
const known = (...rides: Queue[]): QueuesNow => ({ status: "known", rides, checkedAt: 0 });
const found = (...rides: Queue[]) =>
  closuresWorthKnowing(known(...rides), PARK, NOW).map(({ id, reason }) => [id, reason.kind]);

describe("which closed rides are worth knowing about", () => {
  it.each([
    ["down", "2030-01-15T11:00", "stopped"],
    ["closed", "2030-01-15T11:00", "closed-today"],
    ["closed", "2030-01-14T22:00", "not-opened-today"],
    ["closed", "2030-01-08T12:00", "not-opened-today"],
    ["closed", null, "closed-today"],
  ] as const)("shows even a small ride that is %s since %s", (status, since, kind) => {
    expect(found(ride(TEA_CUPS, status, since))).toEqual([[TEA_CUPS, kind]]);
  });

  it.each([
    ["closed", "2030-01-08T11:59", "long-term"],
    ["refurbishment", "2030-01-15T11:00", "refurbishment"],
  ] as const)("shows a lasting closure (%s) only for a big ride", (status, since, kind) => {
    expect(found(ride(TEA_CUPS, status, since), ride(PETER_PAN, status, since))).toEqual([
      [PETER_PAN, kind],
    ]);
  });

  it("leaves out open rides, unknown rides and the other park", () => {
    expect(
      found(
        ride(BIG_THUNDER, "open", "2030-01-15T11:00"),
        ride(PETER_PAN, "unknown", "2030-01-15T11:00"),
        ride(TEA_CUPS, "down", "2030-01-15T11:00", "adventure-world"),
      ),
    ).toEqual([]);
  });

  it("puts today's closures first, then the busiest rides", () => {
    expect(
      found(
        ride(PETER_PAN, "closed", "2029-09-06T20:00"),
        ride(TEA_CUPS, "down", "2030-01-15T11:00"),
        ride(BIG_THUNDER, "down", "2030-01-15T11:00"),
      ).map(([id]) => id),
    ).toEqual([BIG_THUNDER, TEA_CUPS, PETER_PAN]);
  });
});

describe("a ride closed by its own timetable", () => {
  const hours = (from: string, until: string) =>
    parseRideHours(
      { schedule: [{ type: "OPERATING", openingTime: at(from), closingTime: at(until) }] },
      0,
    );

  it.each([
    ["finished for the day", hours("2030-01-15T09:00", "2030-01-15T12:00"), true],
    ["not started yet", hours("2030-01-15T12:30", "2030-01-15T17:30"), true],
    ["meant to be running", hours("2030-01-15T09:00", "2030-01-15T17:00"), false],
    ["running since yesterday", hours("2030-01-14T09:00", "2030-01-15T13:00"), false],
    ["without hours today", hours("2030-01-16T09:00", "2030-01-16T17:00"), false],
    ["still being checked", { status: "checking" } as const, true],
    ["without readable hours", { status: "unknown" } as const, false],
  ])("is left out when expected: %s", (_, reading, expected) => {
    expect(isOutsidePlannedHours(reading, NOW)).toBe(expected);
  });
});
