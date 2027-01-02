import type { InferUITools, UIMessage } from "ai";
import { z } from "zod";

export const LONGEST_QUESTION = 500;
export const LONGEST_CHAT = 60;

const clock = z.string().describe("24-hour time in Paris");
const known = z.string().nullable().describe("null means not known");

export const ideaSchema = z.object({
  id: z.string(),
  kind: z.enum(["ride", "meal", "show"]),
  name: z.string(),
  where: known,
  facts: z.array(z.string()),
  /** What to save when someone adds it. */
  placeId: z.string(),
  startsAt: z.iso.datetime().nullable(),
});
export type Idea = z.infer<typeof ideaSchema>;

const ideasSchema = z.object({
  now: clock,
  ideas: z.array(ideaSchema),
  notes: z.array(z.string()),
});
export type Ideas = z.infer<typeof ideasSchema>;

const dayItemSchema = z.object({
  time: clock.nullable(),
  what: z.string(),
  state: z.enum(["done", "planned", "booked"]),
});

/** The browser answers all of these, from the same planner and live feeds as the rest of the app. */
export const stardustTools = {
  whatsNext: {
    description:
      "The planner's single best idea for right now, weighing queues, bookings, meals, shows and weather. Start here for 'what should we do next'.",
    inputSchema: z.object({}),
    outputSchema: ideasSchema.extend({ headline: z.string(), reason: z.string() }),
  },
  findRides: {
    description:
      "Rides that suit this group and fit before their next booking, best first. Use indoorsOnly for rain or cold.",
    inputSchema: z.object({
      indoorsOnly: z.boolean(),
      gentleOnly: z.boolean(),
      maxWaitMinutes: z.number().int().positive().nullable().describe("null keeps their own limit"),
    }),
    outputSchema: ideasSchema,
  },
  checkRide: {
    description:
      "One named ride: its queue, whether it is running, and anything that rules it out.",
    inputSchema: z.object({ name: z.string().max(80) }),
    outputSchema: ideasSchema,
  },
  findFood: {
    description: "Places to eat that are open now and fit before their next booking, best first.",
    inputSchema: z.object({ service: z.enum(["any", "counter", "buffet", "table"]) }),
    outputSchema: ideasSchema,
  },
  findShows: {
    description:
      "Shows, parades and fireworks still to come today that don't clash with a booking, soonest first.",
    inputSchema: z.object({}),
    outputSchema: ideasSchema,
  },
  seeDay: {
    description: "What is done, planned and booked today, with the park hours and the weather.",
    inputSchema: z.object({}),
    outputSchema: z.object({
      now: clock,
      day: z.array(dayItemSchema),
      parks: z.array(z.string()),
      weather: known,
    }),
  },
};

export type ToolName = keyof typeof stardustTools;
export const toolNames = z.enum([
  "whatsNext",
  "findRides",
  "checkRide",
  "findFood",
  "findShows",
  "seeDay",
] satisfies ToolName[]);

export const chatMetadataSchema = z.object({ endedBy: z.string().optional() }).optional();

export type StardustMessage = UIMessage<
  z.infer<typeof chatMetadataSchema>,
  never,
  InferUITools<typeof stardustTools>
>;

export const CARD_MARK = "CARD:";
export const CHOICE_MARK = "CHOICE:";

export const stardustErrorSchema = z.object({
  error: z.enum(["not-ready", "too-many-questions", "chat-too-long"]),
});
export type StardustProblem = z.infer<typeof stardustErrorSchema>["error"];
