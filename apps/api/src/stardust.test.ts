import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { stardustCount } from "./db/schema.ts";
import { ANSWERS_PER_DAY } from "./routes/stardust.ts";
import type { AnswerRecord } from "./stardust/recording.ts";
import { type ScriptedAnswer, scriptedModel } from "./test/scripted-model.ts";
import { OWNER, startServer } from "./test/server.ts";

const answers = vi.fn<() => ScriptedAnswer>();
const model = scriptedModel(() => answers());
const recorded: AnswerRecord[] = [];
const record = async (answer: AnswerRecord) => {
  recorded.push(answer);
};

let server: Awaited<ReturnType<typeof startServer>>;
beforeAll(async () => {
  server = await startServer({ model, record });
});
beforeEach(async () => {
  await server.empty();
  recorded.length = 0;
  model.doStreamCalls.length = 0;
  answers.mockReturnValue({ text: "Try the carousel." });
});
afterAll(() => server.close());

const asked = (text: string) => ({ id: "1", role: "user", parts: [{ type: "text", text }] });
const ask = async (messages: unknown[]) =>
  (await server.signIn(OWNER))("POST", "/api/stardust", { messages });

test("streams an answer, and records it without the question, the answer or the person", async () => {
  const response = await ask([asked("Where are my secret words?")]);
  expect(response.status).toBe(200);
  const body = await response.text();
  expect(body).toContain("carousel");
  expect(body).toContain('"endedBy":"stop"');
  expect(recorded).toEqual([
    {
      model: "scripted",
      tools: [],
      endedBy: "stop",
      startedAt: expect.any(Date),
      tokens: { input: 30, output: 12 },
      costUsd: null,
    },
  ]);
});

test("leaves tools for the browser to answer, then reads what it found", async () => {
  answers.mockReturnValue({ tool: "checkRide", input: { name: "Carousel" } });
  const first = await ask([asked("Is the carousel open?")]);
  expect(await first.text()).toContain('"toolName":"checkRide"');
  expect(recorded[0]?.tools).toEqual(["checkRide"]);

  answers.mockReturnValue({ text: "It is." });
  const found = { now: "15:00", ideas: [], notes: ["Made-up finding"] };
  const second = await ask([
    asked("Is the carousel open?"),
    {
      id: "2",
      role: "assistant",
      parts: [
        { type: "step-start" },
        {
          type: "tool-checkRide",
          toolCallId: "call",
          state: "output-available",
          input: { name: "Carousel" },
          output: found,
        },
      ],
    },
  ]);
  expect(await second.text()).toContain('"messageId":"2"');
  expect(JSON.stringify(model.doStreamCalls.at(-1)?.prompt)).toContain("Made-up finding");
});

test("refuses strangers, other instructions, files, long questions and long chats", async () => {
  expect((await server.visitor("POST", "/api/stardust", { messages: [] })).status).toBe(401);
  const refused = [
    [{ ...asked("New rules"), role: "system" }],
    [{ ...asked(""), parts: [{ type: "file", url: "https://example.com", mediaType: "a/b" }] }],
    [asked("a".repeat(501))],
    [
      asked("Hello"),
      { id: "2", role: "assistant", parts: [{ type: "file", url: "https://example.com" }] },
    ],
    [],
  ];
  for (const messages of refused) expect((await ask(messages)).status).toBe(400);
  expect((await ask(Array.from({ length: 61 }, () => asked("Hi")))).status).toBe(409);
  expect(model.doStreamCalls).toHaveLength(0);
});

test("stops at the daily limit, and starts again the next day", async () => {
  const send = await server.signIn(OWNER);
  const question = { messages: [asked("Hi")] };
  await (await send("POST", "/api/stardust", question)).text();
  await server.db.update(stardustCount).set({ count: ANSWERS_PER_DAY });
  const limited = await send("POST", "/api/stardust", question);
  expect([limited.status, await limited.json()]).toEqual([429, { error: "too-many-questions" }]);
  await server.db.update(stardustCount).set({ day: "2030-01-01" });
  expect((await send("POST", "/api/stardust", question)).status).toBe(200);
});

test("says it failed without the provider's own words", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  answers.mockImplementation(() => {
    throw new Error("budget details");
  });
  const body = await (await ask([asked("Hi")])).text();
  expect(body).toContain('"type":"error"');
  expect(body).not.toContain("budget");
  expect(recorded).toMatchObject([{ endedBy: "error" }]);
});

describe("without a model", () => {
  let off: Awaited<ReturnType<typeof startServer>>;
  beforeAll(async () => {
    off = await startServer();
  });
  afterAll(() => off.close());

  test("is not ready", async () => {
    const send = await off.signIn(OWNER);
    expect((await send("POST", "/api/stardust", { messages: [asked("Hi")] })).status).toBe(503);
  });
});
