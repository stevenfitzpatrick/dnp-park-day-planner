import { formatParisTime } from "@planner/planning-engine";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { z } from "zod";
import { type Found, foundSchema, type Idea } from "./ideas.ts";

export type AnswerStyle = "one" | "list" | "plan";

type Prompt = Parameters<MockLanguageModelV4["doStream"]>[0]["prompt"];
type Call = { tool: string; input: Record<string, unknown> };
type Reply = { text?: string; call?: Call };

const CANT_CHANGE_BOOKINGS =
  "I can't change or cancel a booking. The restaurant's own booking page or the Disneyland Paris app can. I can find something else that fits around it.";
const NOT_SURE =
  "I'm only a pretend helper for this try-out, so I know a few things. Ask me for something gentle, indoors or with a short queue, where to eat, what shows are on, or to plan your evening.";

const asked = (text: string, ...words: string[]) =>
  words.some((word) => new RegExp(`\\b${word}`, "i").test(text));

const rideCall = (text: string): Call => ({
  tool: "findRides",
  input: {
    gentle: asked(text, "gentle", "tired", "calm", "scary", "little", "toddler", "slow", "nap"),
    indoors: asked(text, "indoor", "inside", "rain", "wet", "cold", "warm", "dry"),
    maxWaitMinutes: asked(text, "short", "quick", "no queue") ? 20 : null,
  },
});

export function firstStep(text: string): Reply {
  if (asked(text, "cancel", "change (my|our|the)", "move (my|our|the)", "rebook", "booking"))
    return { text: CANT_CHANGE_BOOKINGS };
  if (asked(text, "evening", "plan", "tonight", "rest of (the|our|my) day"))
    return {
      call: {
        tool: "askPace",
        input: {
          question: "What sort of evening do you want?",
          choices: ["Slow and gentle", "Fit in as much as we can"],
        },
      },
    };
  if (asked(text, "eat", "food", "hungry", "snack", "lunch", "dinner", "restaurant", "drink"))
    return { call: { tool: "findFood", input: {} } };
  if (asked(text, "show", "parade", "firework", "sit"))
    return { call: { tool: "findShows", input: {} } };
  const words =
    /\b(ride|gentle|tired|calm|scary|little|toddler|slow|indoor|inside|rain|wet|cold|warm|dry|short|quick|queue|next|do|go|something|fun|big|fast|hour)/i;
  return words.test(text) ? { call: rideCall(text) } : { text: NOT_SURE };
}

const queueWords = (minutes: number | null) => {
  if (minutes === null) return "I can't see its queue right now.";
  return minutes === 0 ? "There's no queue right now." : `The queue is ${minutes} minutes.`;
};

export function describe({ kind, name, waitMinutes, startsAt, reasons }: Idea): string {
  if (kind === "ride") return `${name} would suit. ${queueWords(waitMinutes)}`;
  if (kind === "show")
    return `${name} is on${startsAt ? ` at ${formatParisTime(startsAt)}` : ""}, and it fits around your plans.`;
  return `${name} is open now. ${reasons[0]?.words ?? ""}.`;
}

const numbers = ["No", "One", "Two", "Three", "Four", "Five"];

function present({ ideas, whyNone, nextPlan }: Found, style: AnswerStyle, isPlan: boolean): Reply {
  const [best] = ideas;
  if (!best) return { text: `${whyNone ?? "I couldn't find anything."} Try asking another way.` };
  if (isPlan) {
    const around = nextPlan
      ? ` around ${nextPlan.title} at ${formatParisTime(nextPlan.startsAt)}`
      : " for this evening";
    return {
      text: `${numbers[ideas.length] ?? ideas.length} ${ideas.length === 1 ? "idea" : "ideas"}${around}. Take out anything you don't fancy.`,
      call: { tool: "addToDay", input: { ideaIds: ideas.map(({ id }) => id) } },
    };
  }
  if (style === "list")
    return {
      text:
        ideas.length === 1
          ? "One that suits. Tap + to add it."
          : `${numbers[ideas.length]} that suit, best first. Tap + to add one.`,
    };
  return { text: describe(best), call: { tool: "addToDay", input: { ideaIds: [best.id] } } };
}

const callInput = z.object({ ideaIds: z.array(z.string()) });

function lastFound(prompt: Prompt): Found | null {
  const results = prompt.flatMap((message) =>
    message.role === "tool"
      ? message.content.flatMap((part) =>
          part.type === "tool-result" && part.output.type === "json" ? [part.output.value] : [],
        )
      : [],
  );
  return results.flatMap((value) => foundSchema.safeParse(value).data ?? []).at(-1) ?? null;
}

const offers = (prompt: Prompt) =>
  prompt.flatMap((message) =>
    message.role === "assistant"
      ? message.content.flatMap((part) =>
          part.type === "tool-call" && part.toolName === "addToDay"
            ? [callInput.safeParse(part.input).data?.ideaIds ?? []]
            : [],
        )
      : [],
  );

const offeredIds = (prompt: Prompt) => offers(prompt).flat();
const lastOffer = (prompt: Prompt) => offers(prompt).at(-1)?.length ?? 0;

function afterAdding(prompt: Prompt, wasAdded: boolean): Reply {
  const offered = offeredIds(prompt);
  if (wasAdded)
    return {
      text: lastOffer(prompt) > 1 ? "Done. Your day is updated." : "Done. It's in your day.",
    };
  const next = lastFound(prompt)?.ideas.find(({ id }) => !offered.includes(id));
  return next
    ? {
        text: `No problem. ${describe(next)}`,
        call: { tool: "addToDay", input: { ideaIds: [next.id] } },
      }
    : { text: "No problem, nothing was added. Tell me what you'd like instead." };
}

export function nextStep(prompt: Prompt, style: AnswerStyle): Reply {
  const last = prompt.at(-1);
  if (last?.role === "user") {
    const text = last.content
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join(" ");
    return firstStep(text);
  }
  const result =
    last?.role === "tool" ? last.content.findLast((part) => part.type === "tool-result") : null;
  if (!result) return { text: NOT_SURE };
  if (result.toolName === "addToDay") return afterAdding(prompt, result.output.type === "json");
  if (result.toolName === "askPace") {
    const isSlow = JSON.stringify(result.output).includes("Slow");
    return { call: { tool: "planEvening", input: { pace: isSlow ? "slow" : "busy" } } };
  }
  const found = lastFound(prompt);
  return found ? present(found, style, result.toolName === "planEvening") : { text: NOT_SURE };
}

const nothingUsed = {
  inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 0, text: 0, reasoning: 0 },
};

/** Stands in for a real model: it picks tools by keyword and only repeats facts the tools returned. */
export const pretendModel = (style: AnswerStyle, { thinkMs = 900, wordMs = 45 } = {}) =>
  new MockLanguageModelV4({
    modelId: "pretend",
    doStream: async ({ prompt, abortSignal }) => {
      const { text, call } = nextStep(prompt, style);
      const id = crypto.randomUUID();
      const words = text?.match(/\S+\s*/g) ?? [];
      const stream = simulateReadableStream({
        initialDelayInMs: thinkMs,
        chunkDelayInMs: wordMs,
        chunks: [
          ...(text
            ? [
                { type: "text-start" as const, id },
                ...words.map((delta) => ({ type: "text-delta" as const, id, delta })),
                { type: "text-end" as const, id },
              ]
            : []),
          ...(call
            ? [
                {
                  type: "tool-call" as const,
                  toolCallId: crypto.randomUUID(),
                  toolName: call.tool,
                  input: JSON.stringify(call.input),
                },
              ]
            : []),
          {
            type: "finish" as const,
            finishReason: {
              unified: call ? ("tool-calls" as const) : ("stop" as const),
              raw: undefined,
            },
            usage: nothingUsed,
          },
        ],
      });
      return {
        stream: abortSignal
          ? stream.pipeThrough(new TransformStream(), { signal: abortSignal })
          : stream,
      };
    },
  });
