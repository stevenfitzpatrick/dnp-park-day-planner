import { describe, expect, it } from "vitest";
import { type Season, seasons } from "../data/seasons.ts";
import { seasonOn } from "./season.ts";

const themeOn = (date: string, listed?: Season[]) => seasonOn(date, listed)?.theme ?? null;

describe("which season is on", () => {
  it.each([
    ["2026-11-01", "halloween"],
    ["2026-11-02", null],
    ["2026-11-06", null],
    ["2026-11-07", "christmas"],
    ["2027-01-06", "christmas"],
    ["2027-01-07", null],
    ["2027-04-11", null],
    ["2027-04-12", "anniversary"],
  ])("on %s it is %s", (date, theme) => {
    expect(themeOn(date)).toBe(theme);
  });

  it("puts a newer season ahead of one still running with no end announced", () => {
    const anniversary: Season = {
      name: "Long",
      theme: "anniversary",
      first: "2030-01-01",
      last: null,
    };
    const halloween: Season = {
      name: "Short",
      theme: "halloween",
      first: "2030-10-01",
      last: "2030-11-01",
    };
    const listed = [anniversary, halloween];
    expect(themeOn("2030-10-15", listed)).toBe("halloween");
    expect(themeOn("2030-11-02", listed)).toBe("anniversary");
  });

  it("lists the seasons in the order they start", () => {
    const starts = seasons.map(({ first }) => first);
    expect(starts).toEqual(starts.toSorted());
  });
});
