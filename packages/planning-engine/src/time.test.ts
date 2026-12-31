import { describe, expect, it } from "vitest";
import {
  daysBetween,
  formatDay,
  formatParisTime,
  formatShortDay,
  formatTripLength,
  listDays,
  minutesBetween,
  parisDate,
  parisTimeToInstant,
  parisTimeToInstantOrNull,
} from "./index.ts";

describe("Paris time", () => {
  it("handles winter and summer offsets", () => {
    expect(parisTimeToInstant("2026-01-15", "11:15")).toBe("2026-01-15T10:15:00.000Z");
    expect(parisTimeToInstant("2026-06-15", "11:15")).toBe("2026-06-15T09:15:00.000Z");
  });

  it("loses an hour when the clocks go forward", () => {
    const before = parisTimeToInstant("2027-03-28", "01:30");
    const after = parisTimeToInstant("2027-03-28", "03:30");
    expect(minutesBetween(before, after)).toBe(60);
    expect(() => parisTimeToInstant("2027-03-28", "02:30")).toThrow();
    expect(parisTimeToInstantOrNull("2027-03-28", "02:30")).toBeNull();
  });

  it("uses the Paris calendar day, not the UTC one", () => {
    expect(parisDate("2026-06-10T22:30:00.000Z")).toBe("2026-06-11");
    expect(formatParisTime("2026-06-10T22:30:00.000Z")).toBe("00:30");
  });

  it("rejects nonsense", () => {
    expect(() => parisTimeToInstant("2026-06-10", "")).toThrow();
  });
});

describe("calendar days", () => {
  it("counts whole days across a clock change", () => {
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2);
    expect(daysBetween("2027-03-29", "2027-03-27")).toBe(-2);
  });

  it.each([
    ["2027-03-27", "1 day"],
    ["2027-03-28", "2 days, 1 night"],
    ["2027-03-30", "4 days, 3 nights"],
  ])("describes a trip from 27 March to %s as %s", (last, length) => {
    expect(formatTripLength("2027-03-27", last)).toBe(length);
  });

  it("lists every day, both ends included", () => {
    expect(listDays("2027-03-27", "2027-03-29")).toEqual([
      "2027-03-27",
      "2027-03-28",
      "2027-03-29",
    ]);
    expect(listDays("2027-03-29", "2027-03-27")).toEqual([]);
  });

  it("names a day", () => {
    expect(formatDay("2026-06-10")).toBe("Wed 10 June");
    expect(formatShortDay("2030-01-06")).toBe("6 Jan");
  });
});
