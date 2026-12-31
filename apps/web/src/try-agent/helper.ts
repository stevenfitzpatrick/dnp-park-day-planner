import { Chat, useChat } from "@ai-sdk/react";
import type { Preferences, Snapshot } from "@planner/planning-engine";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import type { HelperMessage } from "../../../api/src/try-agent/agent.ts";
import type { Idea } from "../../../api/src/try-agent/ideas.ts";
import { type Look, tryOut, useTryOut } from "./settings.ts";
import { voice } from "./voice.ts";

export type { HelperMessage, Idea };
export type Part = HelperMessage["parts"][number];
export type AddPart = Extract<Part, { type: "tool-addToDay" }>;
export type AskPart = Extract<Part, { type: "tool-askPace" }>;

/** What the planner knows right now. The browser already has it all, so each ask sends it along. */
export const plannerFacts: { current: { snapshot: Snapshot; preferences: Preferences } | null } = {
  current: null,
};

const styles = { "1": "one", "2": "list", "3": "one", "4": "plan", "5": "one" } as const;

export const textOf = (message: HelperMessage | undefined) =>
  (message?.parts ?? []).flatMap((part) => (part.type === "text" ? [part.text] : [])).join(" ");

const createChat = (look: Look) =>
  new Chat<HelperMessage>({
    transport: new DefaultChatTransport({
      api: "/api/try-agent",
      fetch: (input, init) => {
        if (!tryOut.current().hasSignal) throw new TypeError("No signal");
        return fetch(input, init);
      },
      prepareSendMessagesRequest: ({ messages }) => {
        if (!plannerFacts.current) throw new Error("The live park times haven't arrived yet");
        return { body: { messages, facts: plannerFacts.current, style: styles[look] } };
      },
    }),
    sendAutomaticallyWhen: (options) =>
      lastAssistantMessageIsCompleteWithApprovalResponses(options) ||
      lastAssistantMessageIsCompleteWithToolCalls(options),
    onFinish: ({ message, isAbort, isError }) => {
      if (look !== "3" || isAbort || isError) return;
      const words = message.parts.findLast((part) => part.type === "text")?.text;
      if (words) voice.say(words);
    },
  });

const chats: Record<Look, Chat<HelperMessage>> = {
  "1": createChat("1"),
  "2": createChat("2"),
  "3": createChat("3"),
  "4": createChat("4"),
  "5": createChat("5"),
};

export function useHelper() {
  const { look } = useTryOut();
  const { messages, status, error, sendMessage, stop, regenerate, setMessages, ...chat } =
    useChat<HelperMessage>({ chat: chats[look] });
  const last = messages.at(-1);
  const isBusy = status === "submitted" || status === "streaming";
  const isWaiting = (part: AddPart) =>
    part.state === "approval-requested" && (last?.parts.includes(part) ?? false);
  return {
    messages,
    isBusy,
    isThinking: status === "submitted",
    error,
    ask: (text: string) => {
      voice.stop();
      void sendMessage({ text });
    },
    stop: () => void stop(),
    retry: () => void regenerate(),
    startAgain: () => {
      void stop();
      setMessages([]);
    },
    isWaiting,
    answer: (part: AddPart, approved: boolean) => {
      if (part.state === "approval-requested" && isWaiting(part))
        void chat.addToolApprovalResponse({ id: part.approval.id, approved });
    },
    choose: ({ toolCallId }: AskPart, output: string) =>
      void chat.addToolOutput({ tool: "askPace", toolCallId, output }),
  };
}
export type Helper = ReturnType<typeof useHelper>;

/** Every idea the tools have returned. The model only names them, so nothing it says can be added. */
export const ideasIn = (messages: HelperMessage[]): Map<string, Idea> =>
  new Map(
    messages.flatMap(({ parts }) =>
      parts.flatMap((part) => foundIn(part)?.ideas.map((idea) => [idea.id, idea] as const) ?? []),
    ),
  );

export function foundIn(part: Part) {
  switch (part.type) {
    case "tool-findRides":
    case "tool-findFood":
    case "tool-findShows":
    case "tool-planEvening":
      return part.state === "output-available" ? part.output : null;
    default:
      return null;
  }
}

export const isLookup = ({ type }: Part) =>
  type === "tool-findRides" ||
  type === "tool-findFood" ||
  type === "tool-findShows" ||
  type === "tool-planEvening";

export const ideaIdsOf = ({ input }: AddPart): string[] =>
  input?.ideaIds?.flatMap((id) => (id ? [id] : [])) ?? [];

/** The question it is waiting on, or the one already answered. */
export function questionOf(part: Part | undefined) {
  if (part?.type !== "tool-askPace" || part.state === "input-streaming" || !part.input) return null;
  const { question = "", choices = [] } = part.input;
  return {
    part,
    question,
    choices: choices.flatMap((choice) => (choice ? [choice] : [])),
    isOpen: part.state === "input-available",
  };
}

export const openQuestionIn = (message: HelperMessage | undefined) => {
  const asked = questionOf(message?.parts.findLast(({ type }) => type === "tool-askPace"));
  return asked?.isOpen ? asked : null;
};
