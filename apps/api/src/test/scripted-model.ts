import type { ToolName } from "@planner/stardust";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

export type ScriptedAnswer = { text: string } | { tool: ToolName; input: object };

type Call = Parameters<MockLanguageModelV4["doStream"]>[0];
type Stream = Awaited<ReturnType<MockLanguageModelV4["doStream"]>>["stream"];
type Chunk = Stream extends ReadableStream<infer Part> ? Part : never;

/** Stands in for a real model, so no test needs a key or costs anything. */
export const scriptedModel = (answerTo: (call: Call) => ScriptedAnswer, delayMs = 0) =>
  new MockLanguageModelV4({
    modelId: "scripted",
    doStream: async (call) => {
      const answer = answerTo(call);
      const body: Chunk[] =
        "text" in answer
          ? [
              { type: "text-start", id: "text" },
              ...answer.text
                .split(/(?<=\s)/)
                .map((delta): Chunk => ({ type: "text-delta", id: "text", delta })),
              { type: "text-end", id: "text" },
            ]
          : [
              {
                type: "tool-call",
                toolCallId: crypto.randomUUID(),
                toolName: answer.tool,
                input: JSON.stringify(answer.input),
              },
            ];
      const finish: Chunk = {
        type: "finish",
        finishReason: { unified: "text" in answer ? "stop" : "tool-calls", raw: undefined },
        usage: {
          inputTokens: { total: 30, noCache: 30, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 12, text: 12, reasoning: undefined },
        },
      };
      return {
        stream: simulateReadableStream({
          chunks: [...body, finish],
          initialDelayInMs: delayMs,
          chunkDelayInMs: delayMs,
        }),
      };
    },
  });
