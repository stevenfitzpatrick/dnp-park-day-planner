import {
  chatMetadataSchema,
  LONGEST_CHAT,
  LONGEST_QUESTION,
  type StardustMessage,
  stardustTools,
} from "@planner/stardust";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  safeValidateUIMessages,
  streamText,
  toUIMessageStream,
} from "ai";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { Database } from "../db/database.ts";
import { stardustCount } from "../db/schema.ts";
import { type AppEnv, readBody, refuse } from "../http.ts";
import { instructions } from "../stardust/instructions.ts";
import type { Stardust } from "../stardust/stardust.ts";

/** Each question takes two or three. The gateway key's own budget is the limit for everyone together. */
export const ANSWERS_PER_DAY = 120;
const LONGEST_ANSWER_TOKENS = 6000;
const GIVE_UP_AFTER = 45_000;

const isToolPart = (type: string) => type.startsWith("tool-");
const partSchema = z.looseObject({
  type: z
    .string()
    .refine((type) => ["text", "reasoning", "step-start"].includes(type) || isToolPart(type)),
});
const bodySchema = z.object({
  messages: z
    .array(
      z.discriminatedUnion("role", [
        z.looseObject({
          role: z.literal("user"),
          parts: z
            .array(z.object({ type: z.literal("text"), text: z.string().max(LONGEST_QUESTION) }))
            .length(1),
        }),
        z.looseObject({ role: z.literal("assistant"), parts: z.array(partSchema) }),
      ]),
    )
    .min(1),
});

const gatewayCostSchema = z.object({ gateway: z.object({ cost: z.coerce.number() }) });

async function countAnswer(db: Database, userId: string): Promise<number> {
  const { count, day } = stardustCount;
  const today = sql`(now() at time zone 'Europe/Paris')::date`;
  const [counted] = await db
    .insert(stardustCount)
    .values({ userId, day: today, count: 1 })
    .onConflictDoUpdate({
      target: stardustCount.userId,
      set: { day: today, count: sql`case when ${day} = ${today} then ${count} + 1 else 1 end` },
    })
    .returning({ count });
  return counted?.count ?? 1;
}

export const stardustRoutes = (db: Database, stardust: Stardust | null) =>
  new Hono<AppEnv>().post("/", async (c) => {
    if (!stardust) throw refuse(503, "not-ready");
    const body = await readBody(c, bodySchema);
    if (body.messages.length > LONGEST_CHAT) throw refuse(409, "chat-too-long");
    const validated = await safeValidateUIMessages<StardustMessage>({
      messages: body.messages,
      metadataSchema: chatMetadataSchema,
      tools: stardustTools,
    });
    if (!validated.success) throw refuse(400, "invalid-request");
    const { userId } = c.get("access");
    if ((await countAnswer(db, userId)) > ANSWERS_PER_DAY) throw refuse(429, "too-many-questions");

    const { model, record } = stardust;
    const startedAt = new Date();
    const save = (details: Partial<Parameters<typeof record>[0]>) =>
      record({
        model: typeof model === "string" ? model : model.modelId,
        tools: [],
        endedBy: "error",
        startedAt,
        tokens: { input: 0, output: 0 },
        costUsd: null,
        ...details,
      }).catch(() => {});
    const result = streamText({
      model,
      instructions,
      messages: await convertToModelMessages(validated.data, {
        tools: stardustTools,
        ignoreIncompleteToolCalls: true,
      }),
      tools: stardustTools,
      maxOutputTokens: LONGEST_ANSWER_TOKENS,
      maxRetries: 1,
      abortSignal: AbortSignal.any([c.req.raw.signal, AbortSignal.timeout(GIVE_UP_AFTER)]),
      providerOptions: { gateway: { caching: "auto" } },
      onError: async ({ error }) => {
        console.error("Stardust failed:", error instanceof Error ? error.name : "unknown");
        await save({ endedBy: "error" });
      },
      onAbort: () => save({ endedBy: "stopped" }),
      onEnd: ({ finishReason, toolCalls, usage, providerMetadata }) =>
        save({
          tools: toolCalls.map(({ toolName }) => toolName),
          endedBy: finishReason,
          tokens: { input: usage.inputTokens ?? 0, output: usage.outputTokens ?? 0 },
          costUsd: gatewayCostSchema.safeParse(providerMetadata).data?.gateway.cost ?? null,
        }),
    });
    return createUIMessageStreamResponse({
      stream: toUIMessageStream<typeof stardustTools, StardustMessage>({
        stream: result.stream,
        tools: stardustTools,
        originalMessages: validated.data,
        messageMetadata: ({ part }) =>
          part.type === "finish" ? { endedBy: part.finishReason } : undefined,
        onError: () => "failed",
      }),
    });
  });
