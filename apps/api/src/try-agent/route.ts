import { preferencesSchema, snapshotSchema } from "@planner/planning-engine";
import { createAgentUIStreamResponse } from "ai";
import { z } from "zod";
import { createHelper } from "./agent.ts";

const askSchema = z.object({
  messages: z.array(z.looseObject({ parts: z.array(z.looseObject({ type: z.string() })) })),
  facts: z.object({ snapshot: snapshotSchema, preferences: preferencesSchema }),
  style: z.enum(["one", "list", "plan"]),
});
type Ask = z.infer<typeof askSchema>;

const unanswered = new Set(["approval-requested", "input-available", "input-streaming"]);

/** A model can't be sent a tool call with no result, so ideas nobody answered are left out. */
export const withoutUnanswered = (messages: Ask["messages"]): Ask["messages"] =>
  messages.map((message) => ({
    ...message,
    parts: message.parts.filter(({ state }) => !unanswered.has(String(state))),
  }));

export async function answerHelper(request: Request): Promise<Response> {
  const asked = askSchema.safeParse(await request.json());
  if (!asked.success) return Response.json({ problem: "invalid" }, { status: 400 });
  const { messages, facts, style } = asked.data;
  return createAgentUIStreamResponse({
    agent: createHelper(facts, style),
    uiMessages: withoutUnanswered(messages),
    abortSignal: request.signal,
  });
}
