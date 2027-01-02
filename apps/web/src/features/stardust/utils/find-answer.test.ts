import type { Commitment } from "@planner/planning-engine";
import { stardustTools } from "@planner/stardust";
import { expect, test } from "vitest";
import type { WhatsNextInput } from "@/features/recommendations/utils/whats-next.ts";
import { sampleTrip } from "@/features/trips/utils/trip.ts";
import { at, input, view } from "../test/rainy-afternoon.ts";
import { findAnswer, type Lookup } from "./find-answer.ts";

const look = (
  question: Pick<Lookup, "type" | "input">,
  change: Partial<WhatsNextInput> = {},
  day = view.day,
) =>
  findAnswer({ ...question, toolCallId: "a", state: "input-available" } as Lookup, {
    input: { ...input, ...change },
    day,
  });
const names = (answer: ReturnType<typeof look>) =>
  "ideas" in answer.output ? answer.output.ideas.map(({ name }) => name) : [];

const anyRide = { indoorsOnly: false, gentleOnly: false, maxWaitMinutes: null };

test("staying dry leaves only indoor rides", () => {
  expect(names(look({ type: "tool-findRides", input: anyRide }))).toHaveLength(3);
  expect(names(look({ type: "tool-findRides", input: { ...anyRide, indoorsOnly: true } }))).toEqual(
    ["Peter Pan's Flight"],
  );
});

test("what next says whether they are hungry, as they told the app", () => {
  const question = { type: "tool-whatsNext", input: {} } as const;
  const said = "They said they are not hungry right now";
  expect(look(question, { appetite: "not-hungry" }).output).toMatchObject({
    notes: expect.arrayContaining([said]),
  });
  expect(JSON.stringify(look(question).output)).not.toContain("hungry");
});

test("a gentler or shorter wish is the planner's to apply", () => {
  const gentle = { ...anyRide, gentleOnly: true, maxWaitMinutes: 15 };
  expect(names(look({ type: "tool-findRides", input: gentle }))).toEqual([
    expect.stringMatching(/Dumbo/),
  ]);
  const none = look({ type: "tool-findRides", input: { ...anyRide, maxWaitMinutes: 5 } });
  expect(none.output).toMatchObject({
    ideas: [],
    notes: ["No ride fits that right now", "Walking times are not known"],
  });
});

test("one ride comes with its queue and what rules it out, but nobody's height", () => {
  const trip = {
    ...sampleTrip,
    plan: {
      ...sampleTrip.plan,
      party: [
        { id: "c", kind: "child" as const, label: "Made-up Name", heightCm: 93, ageYears: 4 },
      ],
    },
  };
  const answer = JSON.stringify(
    look({ type: "tool-checkRide", input: { name: "big thunder" } }, { trip }),
  );
  expect(answer).toContain("45 min queue");
  expect(answer).toContain("someone in the group is too short");
  expect(answer).not.toMatch(/Made-up Name|93/);
});

test("names people typed never leave the browser", () => {
  const title = "Made-up Name's birthday";
  const table: Commitment & { partySize: null } = {
    id: "b",
    title,
    kind: "meal",
    placeId: "unknown",
    areaId: "unknown",
    startsAt: at("16:00"),
    durationMinutes: 60,
    arrivalBufferMinutes: 10,
    partySize: null,
  };
  const day = {
    done: [],
    ahead: [
      {
        id: "b",
        name: title,
        at: table.startsAt,
        kind: "meal" as const,
        state: "booked" as const,
        booking: table,
      },
    ],
  };
  const change = { day: { ...input.day, plans: [table] } };
  const next = look({ type: "tool-whatsNext", input: {} }, change, day);
  const whole = look({ type: "tool-seeDay", input: {} }, change, day);
  expect(JSON.stringify([next, whole])).not.toContain("Made-up");
  expect(whole.output).toMatchObject({
    day: [{ time: "16:00", what: "your table", state: "booked" }],
    parks: ["Disneyland Park: open until 21:00"],
  });
});

test("shows carry the time to save, and every answer fits what the server accepts", () => {
  const shows = look({ type: "tool-findShows", input: {} });
  expect(shows.output).toMatchObject({
    ideas: [{ id: "show-P1GS57-1730", startsAt: at("17:30"), placeId: "P1GS57" }],
  });
  const all = [
    shows,
    look({ type: "tool-whatsNext", input: {} }),
    look({ type: "tool-findFood", input: { service: "any" } }),
    look({ type: "tool-seeDay", input: {} }),
  ];
  for (const { tool, output } of all)
    expect(stardustTools[tool].outputSchema.safeParse(output).error).toBeUndefined();
});
