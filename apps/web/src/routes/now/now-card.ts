import type { WhatsNext } from "@/features/recommendations/utils/whats-next.ts";
import type { ExtraMagicTime } from "@/features/rides/utils/extra-magic-time.ts";
import type { ResortState } from "@/services/themeparks/park-hours.ts";

type Closed = Extract<ResortState, { status: "closed" }>;

export type NowCard =
  | { state: "early-entry"; magicTime: ExtraMagicTime }
  | { state: "asleep"; resort: Closed; next: WhatsNext | null }
  | { state: "finding" }
  | { state: "suggesting"; next: WhatsNext }
  | { state: "no-suggestion" };

export type NowFacts = {
  resort: ResortState;
  /** Null unless this visit has early entry coming up or on now. */
  earlyEntry: ExtraMagicTime | null;
  isChecking: boolean;
  next: WhatsNext | null;
};

/** The one place that decides what the top of Now shows. The rules are read from the top. */
export function nowCard({ resort, earlyEntry, isChecking, next }: NowFacts): NowCard {
  if (resort.status === "closed" && resort.mood !== "closing-soon")
    return earlyEntry
      ? { state: "early-entry", magicTime: earlyEntry }
      : { state: "asleep", resort, next };
  if (resort.status === "checking" || isChecking) return { state: "finding" };
  return next ? { state: "suggesting", next } : { state: "no-suggestion" };
}
