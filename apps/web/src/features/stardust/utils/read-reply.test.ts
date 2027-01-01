import type { Ideas, StardustMessage } from "@planner/stardust";
import { expect, test } from "vitest";
import { readReply } from "./read-reply.ts";

const found: Ideas = {
  now: "15:00",
  ideas: [
    {
      id: "ride-1",
      kind: "ride",
      name: "Peter Pan's Flight",
      where: "Fantasyland",
      facts: ["20 min queue", "indoors"],
      placeId: "99999999",
      startsAt: null,
    },
  ],
  notes: [],
};
const question = (text: string): StardustMessage => ({
  id: "1",
  role: "user",
  parts: [{ type: "text", text }],
});
const answer = (text: string, output: Ideas | null = found): StardustMessage => ({
  id: "2",
  role: "assistant",
  parts: [
    ...(output
      ? [
          {
            type: "tool-findFood" as const,
            toolCallId: "a",
            state: "output-available" as const,
            input: { service: "any" as const },
            output,
          },
        ]
      : []),
    { type: "text", text },
  ],
});
const read = (text: string, asked = "What next?") => readReply(answer(text), [question(asked)]);

test("splits an answer into words, cards and choices", () => {
  expect(read("Go now.\nCARD: ride-1\nCARD: made-up\nCHOICE: Quick\nCHOICE: Sit down")).toEqual({
    text: "Go now.",
    ideas: found.ideas,
    choices: ["Quick", "Sit down"],
    lookedAt: ["Found food"],
    isSupported: true,
  });
});

test("never shows half a card or choice line while it arrives", () => {
  for (const half of ["C", "CARD", "CARD: ri", "CHOI", "CHOICE: Qu"])
    expect(read(`Go now.\n${half}`).text).toBe("Go now.");
  expect(read("Go now.\nCan you wait?").text).toBe("Go now.\nCan you wait?");
});

test("waits for the rest of a number before judging it", () => {
  const arriving = { ...answer("It is 15"), metadata: { endedBy: "started" } };
  expect(readReply(arriving, [])).toMatchObject({ text: "It is", isSupported: true });
});

test("keeps an answer whose numbers and rides come from the planner or the question", () => {
  expect(read("Peter Pan’s Flight has a 20 minute queue.").isSupported).toBe(true);
  expect(read("With 2 children, go now.", "We have 2 children").isSupported).toBe(true);
  expect(read("Call 112 or find a Cast Member.").isSupported).toBe(true);
});

test("turns down a number, a hidden id or a ride that nothing backs up", () => {
  expect(read("It is a 4 minute walk.").isSupported).toBe(false);
  expect(read("It is 99999999.").isSupported).toBe(false);
  expect(read("Try Big Thunder Mountain.").isSupported).toBe(false);
  expect(read("Which?\nCHOICE: After 16:00").isSupported).toBe(false);
});

test("remembers what was found earlier in the chat", () => {
  const later = readReply(answer("Still the 20 minute one.\nCARD: ride-1", null), [
    question("What next?"),
    answer("Go now."),
    question("Are you sure?"),
  ]);
  expect(later).toMatchObject({ isSupported: true, ideas: [{ id: "ride-1" }] });
});
