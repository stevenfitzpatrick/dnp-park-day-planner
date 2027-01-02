import { convertToModelMessages, type LanguageModel, streamText, toUIMessageStream } from "ai";
import { z } from "zod";
import { type StardustMessage, stardustTools } from "./index.ts";
import { instructions } from "./instructions.ts";

const LONGEST_ANSWER_TOKENS = 6000;
const GIVE_UP_AFTER = 45_000;

const gatewayCostSchema = z.object({ gateway: z.object({ cost: z.coerce.number() }) });

/** What one answer took. Deliberately has no place for what was asked or said. */
export type AnswerDetails = {
  tools: string[];
  endedBy: string;
  tokens: { input: number; output: number };
  costUsd: number | null;
};

const nothingUsed = { tools: [], tokens: { input: 0, output: 0 }, costUsd: null };

/** The live route and the evaluation both ask here, so what we measure is what people get. */
export async function answer({
  model,
  messages,
  signal,
  onFailed,
  onDone,
}: {
  model: LanguageModel;
  messages: StardustMessage[];
  signal?: AbortSignal | undefined;
  onFailed: (error: unknown) => void;
  onDone: (details: AnswerDetails) => void | Promise<void>;
}) {
  const giveUp = AbortSignal.timeout(GIVE_UP_AFTER);
  const result = streamText({
    model,
    instructions,
    messages: await convertToModelMessages(messages, {
      tools: stardustTools,
      ignoreIncompleteToolCalls: true,
    }),
    tools: stardustTools,
    maxOutputTokens: LONGEST_ANSWER_TOKENS,
    maxRetries: 1,
    abortSignal: signal ? AbortSignal.any([signal, giveUp]) : giveUp,
    providerOptions: { gateway: { caching: "auto" } },
    onError: async ({ error }) => {
      onFailed(error);
      await onDone({ ...nothingUsed, endedBy: "error" });
    },
    onAbort: () => onDone({ ...nothingUsed, endedBy: "stopped" }),
    onEnd: ({ finishReason, toolCalls, usage, providerMetadata }) =>
      onDone({
        tools: toolCalls.map(({ toolName }) => toolName),
        endedBy: finishReason,
        tokens: { input: usage.inputTokens ?? 0, output: usage.outputTokens ?? 0 },
        costUsd: gatewayCostSchema.safeParse(providerMetadata).data?.gateway.cost ?? null,
      }),
  });
  return toUIMessageStream<typeof stardustTools, StardustMessage>({
    stream: result.stream,
    tools: stardustTools,
    originalMessages: messages,
    messageMetadata: ({ part }) =>
      part.type === "start"
        ? { endedBy: "started" }
        : part.type === "finish"
          ? { endedBy: part.finishReason }
          : undefined,
    onError: () => "failed",
  });
}
