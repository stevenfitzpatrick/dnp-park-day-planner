import { addMinutes, parisDate, parisTimeToInstant } from "@planner/planning-engine";
import { samplePreferences, sampleSnapshot } from "@planner/planning-engine/fixtures";
import { describe, expect, it } from "vitest";
import { type Facts, findFood, findRides, findShows, planEvening } from "./ideas.ts";
import { answerHelper, withoutUnanswered } from "./route.ts";

const now = parisTimeToInstant(parisDate(sampleSnapshot.now), "15:40");
const [park] = sampleSnapshot.parks;
if (!park) throw new Error("The sample day has no park");
const closesAt = addMinutes(now, 7 * 60);
const parks = sampleSnapshot.parks.map((p) => ({
  ...p,
  hours: { opensAt: addMinutes(now, -300), closesAt },
}));

const facts: Facts = {
  preferences: { ...samplePreferences, excludedIds: [], avoidThrills: false, avoidOutdoors: false },
  snapshot: {
    ...sampleSnapshot,
    now,
    waitsObservedAt: now,
    currentAreaId: null,
    parks,
    commitments: [],
    conditions: Object.fromEntries(
      sampleSnapshot.activities.map(({ id }, i) => [id, { status: "open", waitMinutes: 5 + i }]),
    ),
    performances: [
      {
        id: "NIGHT x",
        name: "Example Night Show",
        kind: "fireworks",
        parkId: park.id,
        startsAt: addMinutes(now, 5 * 60),
        isLastToday: true,
      },
    ],
    restaurants: [
      {
        id: "diner",
        name: "Example Diner",
        parkId: park.id,
        areaId: null,
        service: "counter",
        closesAt,
        adultPriceFrom: null,
      },
    ],
  },
};

describe("the ideas the pretend helper can find", () => {
  it("only offers indoor, gentle rides when asked", () => {
    const { ideas } = findRides(facts, { gentle: true, indoors: true, maxWaitMinutes: null });
    const byId = new Map(facts.snapshot.activities.map((a) => [a.id, a]));
    expect(ideas.length).toBeGreaterThan(0);
    for (const { id } of ideas) {
      expect(byId.get(id)?.exposure).toBe("indoor");
      expect(byId.get(id)?.intensity).toBe("gentle");
    }
  });

  it("says why when no ride suits", () => {
    const found = findRides(facts, { gentle: false, indoors: false, maxWaitMinutes: 0 });
    expect(found.ideas).toEqual([]);
    expect(found.whyNone).toBeTruthy();
  });

  it("finds food in the middle of the afternoon", () => {
    expect(findFood(facts).ideas.map(({ name }) => name)).toEqual(["Example Diner"]);
  });

  it("finds shows later on, and plans the evening in time order", () => {
    expect(findShows(facts).ideas.map(({ name }) => name)).toEqual(["Example Night Show"]);
    const kinds = planEvening(facts, "slow").ideas.map(({ kind }) => kind);
    expect(kinds).toEqual(["ride", "meal", "show"]);
  });
});

it("leaves out ideas nobody answered before asking again", () => {
  const [message] = withoutUnanswered([
    { parts: [{ type: "text" }, { type: "tool-addToDay", state: "approval-requested" }] },
  ]);
  expect(message?.parts).toEqual([{ type: "text" }]);
});

const send = async (text: string) => {
  const response = await answerHelper(
    new Request("http://localhost/api/try-agent", {
      method: "POST",
      body: JSON.stringify({
        messages: [{ id: "1", role: "user", parts: [{ type: "text", text }] }],
        facts,
        style: "one",
      }),
    }),
  );
  return response.text();
};

it("waits for a yes before anything goes in the day", async () => {
  const stream = await send("Something gentle and indoors?");
  expect(stream).toContain('"toolName":"findRides"');
  expect(stream).toContain("tool-approval-request");
  expect(stream).not.toContain('"added"');
});

it("says it can't change a booking", async () => {
  expect(await send("Cancel our dinner booking")).not.toContain("toolName");
});
