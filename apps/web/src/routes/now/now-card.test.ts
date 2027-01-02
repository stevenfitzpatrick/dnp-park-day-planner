import { expect, test } from "vitest";
import { whatsNext } from "@/features/recommendations/utils/whats-next.ts";
import type { ExtraMagicTime } from "@/features/rides/utils/extra-magic-time.ts";
import { input } from "@/features/stardust/test/rainy-afternoon.ts";
import type { ResortState } from "@/services/themeparks/park-hours.ts";
import { type NowFacts, nowCard } from "./now-card.ts";

const magicTime: ExtraMagicTime = {
  phase: "on",
  startsAt: "2030-01-05T07:30:00Z",
  endsAt: "2030-01-05T08:30:00Z",
  opensToAllAt: null,
  sessions: [],
};
const next = whatsNext(input);
const facts: NowFacts = {
  resort: { status: "normal", notices: [] },
  earlyEntry: null,
  isChecking: false,
  next,
};
const stateOf = (change: Partial<NowFacts>) => nowCard({ ...facts, ...change }).state;
const closed = (mood: "sleeping" | "opening-soon" | "closing-soon"): ResortState => ({
  status: "closed",
  mood,
  parks: [],
});

test("each set of facts lands in one state", () => {
  expect(stateOf({})).toBe("suggesting");
  expect(stateOf({ next: null })).toBe("no-suggestion");
  expect(stateOf({ isChecking: true })).toBe("finding");
  expect(stateOf({ resort: { status: "checking" } })).toBe("finding");
  expect(stateOf({ resort: closed("sleeping"), isChecking: true })).toBe("asleep");
  expect(stateOf({ resort: closed("opening-soon"), earlyEntry: magicTime })).toBe("early-entry");
  expect(stateOf({ resort: closed("closing-soon"), earlyEntry: magicTime })).toBe("suggesting");
});
