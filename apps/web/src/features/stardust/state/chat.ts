import { Chat } from "@ai-sdk/react";
import { type StardustMessage, type StardustProblem, stardustErrorSchema } from "@planner/stardust";
import {
  type ChatTransport,
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import type { Lookup } from "../utils/find-answer.ts";
import { isToolPart } from "../utils/tool-part.ts";

const MOST_STEPS = 6;

const stepsIn = (message: StardustMessage | undefined) =>
  message?.parts.filter(({ type }) => type === "step-start").length ?? 0;

const isWaitingForUs = (message: StardustMessage | undefined) =>
  message?.role === "assistant" && message.metadata?.endedBy === "tool-calls";

export const startChat = (
  transport: ChatTransport<StardustMessage> = new DefaultChatTransport({ api: "/api/stardust" }),
) =>
  new Chat<StardustMessage>({
    transport,
    sendAutomaticallyWhen: ({ messages }) =>
      isWaitingForUs(messages.at(-1)) &&
      stepsIn(messages.at(-1)) < MOST_STEPS &&
      lastAssistantMessageIsCompleteWithToolCalls({ messages }),
  });

let current: { owner: string; chat: Chat<StardustMessage> } | undefined;

/** One chat for as long as the app is open. Someone else signing in never sees it. */
export function chatOf(owner: string): Chat<StardustMessage> {
  if (current?.owner !== owner) current = { owner, chat: startChat() };
  return current.chat;
}

/** What the browser still has to look up before Stardust can go on. */
export function lookupsIn(messages: StardustMessage[]): Lookup[] {
  const last = messages.at(-1);
  if (!last || !isWaitingForUs(last)) return [];
  return last.parts.flatMap((part) =>
    isToolPart(part) && part.state === "input-available" ? [part] : [],
  );
}

/** Marks a chat as stopped while the browser, not the server, was busy. */
export const withoutLookups = (messages: StardustMessage[]): StardustMessage[] =>
  messages.map((message, index) =>
    index === messages.length - 1 && isWaitingForUs(message)
      ? { ...message, metadata: { endedBy: "started" } }
      : message,
  );

export type Problem = StardustProblem | "no-signal" | "failed";

export function problemIn(error: Error): Problem {
  if (error instanceof TypeError) return "no-signal";
  try {
    return stardustErrorSchema.safeParse(JSON.parse(error.message)).data?.error ?? "failed";
  } catch {
    return "failed";
  }
}
