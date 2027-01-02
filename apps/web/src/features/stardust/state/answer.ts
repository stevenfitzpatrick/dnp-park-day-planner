import type { Reply } from "../utils/read-reply.ts";
import type { Problem } from "./chat.ts";

export type Answer =
  | { state: "thinking"; reply: Reply | null }
  | { state: "writing"; reply: Reply }
  | { state: "answered"; reply: Reply }
  | { state: "stopped"; reply: Reply | null }
  | { state: "failed"; problem: Problem };

export type AnswerFacts = {
  /** Null until the first of the answer arrives. */
  reply: Reply | null;
  endedBy: string | undefined;
  isBusy: boolean;
  problem: Problem | null;
};

const STILL_UNFINISHED = "started";
const FINISHED = new Set(["stop", "length"]);

/** The one place that decides which state an answer is in. The rules are read from the top. */
export function answerFrom({ reply, endedBy, isBusy, problem }: AnswerFacts): Answer {
  if (problem) return { state: "failed", problem };
  if (reply && !reply.isSupported) return { state: "failed", problem: "failed" };
  if (isBusy) return reply?.text ? { state: "writing", reply } : { state: "thinking", reply };
  if (!reply || endedBy === STILL_UNFINISHED) return { state: "stopped", reply };
  if (!reply.text || !FINISHED.has(endedBy ?? "")) return { state: "failed", problem: "failed" };
  return { state: "answered", reply };
}

export function spokenStatus(answer: Answer | null, isBusy: boolean): string {
  if (isBusy) return "Stardust is thinking";
  if (answer?.state !== "answered" && answer?.state !== "stopped") return "";
  return answer.reply ? `Stardust: ${answer.reply.text}` : "";
}
