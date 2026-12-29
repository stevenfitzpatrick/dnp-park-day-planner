import { recommend } from "@planner/planning-engine";
import { at } from "@planner/planning-engine/fixtures";
import { describe, expect, it } from "vitest";
import { loadTrip, saveTrip } from "./storage.ts";
import { sampleTrip, type Trip, toSnapshot, tripReducer } from "./trip.ts";

const decide = (trip: Trip) => recommend(toSnapshot(trip), trip.preferences).decision;
const doSmallWorld = {
  type: "complete-activity",
  id: "small-world",
  label: "It's a Small World",
  areaId: "fantasyland",
  finishAt: at("11:40"),
} as const;

describe("replanning", () => {
  it("moves on to lunch once Small World is done, keeping the booking", () => {
    const after = tripReducer(sampleTrip, doSmallWorld);
    expect(after.now).toBe(at("11:40"));
    expect(after.commitments).toEqual(sampleTrip.commitments);
    expect(decide(after).kind).toBe("head-to-booking");
  });

  it("does not suggest a skipped ride", () => {
    const after = tripReducer(sampleTrip, { type: "skip-activity", id: "small-world", label: "x" });
    const decision = decide(after);
    expect(decision.kind === "activity" && decision.ranked[0].activity.id).toBe("dumbo");
  });

  it("undoes the last event exactly", () => {
    expect(tripReducer(tripReducer(sampleTrip, doSmallWorld), { type: "undo" })).toEqual(
      sampleTrip,
    );
    expect(tripReducer(sampleTrip, { type: "undo" })).toEqual(sampleTrip);
  });

  it("starts the meal at the booked time when early and on arrival when late", () => {
    const [lunch] = sampleTrip.commitments;
    if (!lunch) throw new Error("fixture has no lunch");
    const eat = (arriveAt: string) =>
      tripReducer(sampleTrip, { type: "complete-booking", booking: lunch, arriveAt }).now;
    expect(eat(at("12:00"))).toBe(at("13:15"));
    expect(eat(at("12:20"))).toBe(at("13:20"));
  });

  it("ignores a half-typed time", () => {
    expect(tripReducer(sampleTrip, { type: "set-time", time: "" })).toEqual(sampleTrip);
  });
});

describe("storage", () => {
  it("restores what was saved", () => {
    const changed = tripReducer(sampleTrip, { type: "set-area", areaId: "frontierland" });
    saveTrip(changed);
    expect(loadTrip()).toEqual(changed);
  });

  it.each(["not json", "{}", '{"version":99}'])("falls back to the sample for %s", (stored) => {
    localStorage.setItem("park-day-planner:sample-trip", stored);
    expect(loadTrip()).toEqual(sampleTrip);
  });
});
