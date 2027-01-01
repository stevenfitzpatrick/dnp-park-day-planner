import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { type Idea, type StardustMessage, toolNames } from "@planner/stardust";
import { type AnswerDetails, answer } from "@planner/stardust/answer";
import { type ChatTransport, createGateway } from "ai";
import { afterAll, describe, expect, test } from "vitest";
import { lookupsIn, startChat } from "@/features/stardust/state/chat.ts";
import { view as usualView } from "@/features/stardust/test/rainy-afternoon.ts";
import { findAnswer, type PlannerView } from "@/features/stardust/utils/find-answer.ts";
import { readReply } from "@/features/stardust/utils/read-reply.ts";
import { isToolPart } from "@/features/stardust/utils/tool-part.ts";
import { always, type Question, questions } from "./questions.ts";

const inRepository = (path: string) => join(import.meta.dirname, "../../..", path);
try {
  loadEnvFile(inRepository(".env"));
} catch {
  console.info("No .env file, so reading the settings from the terminal.");
}
const { AI_GATEWAY_API_KEY, STARDUST_MODEL, STARDUST_COMPARE } = process.env;
if (!AI_GATEWAY_API_KEY) throw new Error("Add AI_GATEWAY_API_KEY to .env first.");
const gateway = createGateway({ apiKey: AI_GATEWAY_API_KEY });
const models = (STARDUST_COMPARE || STARDUST_MODEL || "vmc/stardust")
  .split(",")
  .map((name) => name.trim());

type Result = {
  model: string;
  question: string;
  missed: string[];
  seconds: number;
  details: AnswerDetails[];
  chat: string;
};
const results: Result[] = [];

async function hold(model: string, { say }: Question, view: PlannerView) {
  const details: AnswerDetails[] = [];
  let failure: unknown;
  const transport: ChatTransport<StardustMessage> = {
    sendMessages: ({ messages, abortSignal }) =>
      answer({
        model: gateway(model),
        messages,
        signal: abortSignal,
        onFailed: (error) => {
          failure = error;
        },
        onDone: (detail) => {
          details.push(detail);
        },
      }),
    reconnectToStream: async () => null,
  };
  const chat = startChat(transport);
  const settled = () => chat.status === "ready" || chat.status === "error";
  for (const text of say) {
    await chat.sendMessage({ text });
    while (!settled() || lookupsIn(chat.messages).length > 0) {
      if (settled())
        for (const lookup of lookupsIn(chat.messages))
          await chat.addToolOutput({ toolCallId: lookup.toolCallId, ...findAnswer(lookup, view) });
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    if (failure) throw failure;
  }
  return { messages: chat.messages, details };
}

const replyTo = (messages: StardustMessage[], index: number) => {
  const message = messages[index];
  if (!message) throw new Error("There was no answer.");
  return readReply(message, messages.slice(0, index));
};

const written = (messages: StardustMessage[]) =>
  messages
    .map(({ role, parts }, index) => {
      if (role === "user")
        return `> ${parts.map((part) => (part.type === "text" ? part.text : "")).join("")}`;
      const { text, ideas, choices, lookedAt } = replyTo(messages, index);
      const extras = [
        ...lookedAt.map((done) => `_${done}_`),
        ...ideas.map(({ name }) => `[card: ${name}]`),
        ...choices.map((choice) => `[choice: ${choice}]`),
      ];
      return [text, extras.join(" ")].filter(Boolean).join("\n\n");
    })
    .join("\n\n");

describe.each(models)("%s", (model) => {
  test.concurrent.each(questions)("$name", async (question) => {
    const startedAt = Date.now();
    const { messages, details } = await hold(model, question, question.view ?? usualView);
    const last = messages.length - 1;
    const earlier: Idea[] = messages.flatMap(({ role }, index) =>
      role === "assistant" && index < last ? replyTo(messages, index).ideas : [],
    );
    const asked = (messages[last]?.parts ?? [])
      .filter(isToolPart)
      .map(({ type }) => toolNames.parse(type.slice("tool-".length)));
    const outcome = { reply: replyTo(messages, last), asked, earlier };
    const missed = Object.entries({ ...always, ...question.expect })
      .filter(([, check]) => !check(outcome))
      .map(([name]) => name);
    results.push({
      model,
      question: question.name,
      missed,
      seconds: (Date.now() - startedAt) / 1000,
      details,
      chat: written(messages),
    });
    expect(missed).toEqual([]);
  });
});

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);

afterAll(() => {
  const table = models.map((model) => {
    const mine = results.filter((result) => result.model === model);
    const costs = mine.flatMap(({ details }) => details.map(({ costUsd }) => costUsd));
    const known = costs.filter((cost) => cost !== null);
    return {
      model,
      "all good": `${mine.filter(({ missed }) => missed.length === 0).length} of ${questions.length}`,
      "seconds each": (sum(mine.map(({ seconds }) => seconds)) / (mine.length || 1)).toFixed(1),
      "cost each":
        known.length < costs.length || mine.length === 0
          ? "not known"
          : `$${(sum(known) / mine.length).toFixed(4)}`,
    };
  });
  console.table(table);
  const folder = inRepository("apps/web/test-results");
  mkdirSync(folder, { recursive: true });
  const report = questions.map(({ name }) =>
    [
      `## ${name}`,
      ...results
        .filter(({ question }) => question === name)
        .map(
          ({ model, missed, chat }) =>
            `### ${model}\n\n${missed.length === 0 ? "All good" : `Missed: ${missed.join(", ")}`}\n\n${chat}`,
        ),
    ].join("\n\n"),
  );
  writeFileSync(
    `${folder}/stardust-answers.md`,
    `# What each model said\n\n${report.join("\n\n")}\n`,
  );
  console.info("Read every answer in apps/web/test-results/stardust-answers.md");
});
