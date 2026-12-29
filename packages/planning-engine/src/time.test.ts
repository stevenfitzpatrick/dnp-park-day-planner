import { describe, expect, it } from "vitest";
import { formatParisTime, minutesBetween, parisDate, parisTimeToInstant } from "./index.ts";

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
  });

  it("uses the Paris calendar day, not the UTC one", () => {
    expect(parisDate("2026-06-10T22:30:00.000Z")).toBe("2026-06-11");
    expect(formatParisTime("2026-06-10T22:30:00.000Z")).toBe("00:30");
  });

  it("rejects nonsense", () => {
    expect(() => parisTimeToInstant("2026-06-10", "")).toThrow();
  });
});
