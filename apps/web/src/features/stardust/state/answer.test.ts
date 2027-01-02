import type { StardustMessage } from "@planner/stardust";
import type { ChatTransport, UIMessageChunk } from "ai";
import { expect, test, vi } from "vitest";
import { readReply } from "../utils/read-reply.ts";
import { type AnswerFacts, answerFrom, spokenStatus } from "./answer.ts";
import { problemIn, startChat } from "./chat.ts";

const reply = { text: "Go now.", ideas: [], choices: [], lookedAt: [], isSupported: true };
const facts: AnswerFacts = { reply, endedBy: "stop", isBusy: false, problem: null };
const stateOf = (change: Partial<AnswerFacts>) => answerFrom({ ...facts, ...change }).state;

test("each set of facts lands in one state", () => {
  expect(stateOf({ isBusy: true, reply: null })).toBe("thinking");
  expect(stateOf({ isBusy: true, reply: { ...reply, text: "" } })).toBe("thinking");
  expect(stateOf({ isBusy: true, endedBy: "started" })).toBe("writing");
  expect(stateOf({})).toBe("answered");
  expect(stateOf({ endedBy: "length" })).toBe("answered");
  expect(stateOf({ endedBy: "started" })).toBe("stopped");
  expect(stateOf({ reply: null, endedBy: undefined })).toBe("stopped");
  expect(stateOf({ endedBy: "error" })).toBe("failed");
  expect(stateOf({ reply: { ...reply, text: "" } })).toBe("failed");
  expect(stateOf({ isBusy: true, reply: { ...reply, isSupported: false } })).toBe("failed");
  expect(answerFrom({ ...facts, problem: "no-signal" })).toEqual({
    state: "failed",
    problem: "no-signal",
  });
});

test("only words that are on screen are read out", () => {
  expect(spokenStatus(answerFrom(facts), false)).toBe("Stardust: Go now.");
  expect(spokenStatus(answerFrom({ ...facts, endedBy: "error" }), false)).toBe("");
  expect(spokenStatus(answerFrom(facts), true)).toBe("Stardust is thinking");
});

function scripted() {
  let stream: ReadableStreamDefaultController<UIMessageChunk>;
  const open: ChatTransport<StardustMessage>["sendMessages"] = async ({ abortSignal }) =>
    new ReadableStream<UIMessageChunk>({
      start(controller) {
        stream = controller;
        abortSignal?.addEventListener("abort", () => controller.close());
      },
    });
  const transport: ChatTransport<StardustMessage> = {
    sendMessages: open,
    reconnectToStream: async () => null,
  };
  return {
    transport,
    send: (...chunks: UIMessageChunk[]) => {
      for (const chunk of chunks) stream.enqueue(chunk);
    },
    end: () => stream.close(),
    fail: () => stream.error(new TypeError("offline")),
  };
}

const starts: UIMessageChunk[] = [
  { type: "start", messageMetadata: { endedBy: "started" } },
  { type: "text-start", id: "t" },
];
const words: UIMessageChunk = { type: "text-delta", id: "t", delta: "Go now." };

test("a real chat moves between the states", async () => {
  const server = scripted();
  const chat = startChat(server.transport);
  const now = () => {
    const last = chat.messages.at(-1);
    return answerFrom({
      reply: last?.role === "assistant" ? readReply(last, chat.messages.slice(0, -1)) : null,
      endedBy: last?.metadata?.endedBy,
      isBusy: chat.status === "submitted" || chat.status === "streaming",
      problem: chat.error ? problemIn(chat.error) : null,
    }).state;
  };
  const reaches = (state: string) => vi.waitFor(() => expect(now()).toBe(state));

  void chat.sendMessage({ text: "What next?" });
  await reaches("thinking");
  await chat.stop();
  await reaches("stopped");

  void chat.regenerate();
  await reaches("thinking");
  server.send(...starts, words);
  await reaches("writing");
  await chat.stop();
  await reaches("stopped");

  void chat.regenerate();
  await reaches("thinking");
  server.fail();
  await reaches("failed");

  chat.clearError();
  void chat.regenerate();
  await reaches("thinking");
  server.send(
    ...starts,
    words,
    { type: "text-end", id: "t" },
    { type: "finish", messageMetadata: { endedBy: "stop" } },
  );
  server.end();
  await reaches("answered");
});
