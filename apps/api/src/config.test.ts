import { expect, test, vi } from "vitest";
import { readConfig } from "./config.ts";
import { serve } from "./index.ts";

const settings = {
  DATABASE_URL: "postgresql://database.example/planner",
  BETTER_AUTH_SECRET: "a-made-up-secret-used-only-in-tests",
  GOOGLE_CLIENT_ID: "client-id",
  GOOGLE_CLIENT_SECRET: "client-secret",
  OWNER_EMAIL: "Owner@Example.com",
  APP_URL: "https://planner.example/app",
};

test("reads the settings", () => {
  expect(readConfig(settings)).toMatchObject({
    ownerEmail: "owner@example.com",
    appUrl: "https://planner.example",
  });
});

test("names a missing or short setting without showing its value", () => {
  const read = () =>
    readConfig({ ...settings, BETTER_AUTH_SECRET: "short", OWNER_EMAIL: undefined });
  expect(read).toThrow("Missing or invalid settings: BETTER_AUTH_SECRET, OWNER_EMAIL");
});

test("uses the live address Vercel gives when none is set", () => {
  const onVercel = { ...settings, APP_URL: undefined, VERCEL_ENV: "production" };
  expect(readConfig({ ...onVercel, VERCEL_PROJECT_PRODUCTION_URL: "planner.example" }).appUrl).toBe(
    "https://planner.example",
  );
  expect(() => readConfig(onVercel)).toThrow("Missing or invalid settings: APP_URL");
});

test("stays off in a preview, even with every setting present", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const answer = await serve({ ...settings, VERCEL_ENV: "preview" })(
    new Request("https://preview.example/api/me"),
  );
  expect(answer.status).toBe(503);
  expect(await answer.json()).toEqual({ error: "not-ready" });
});

test("tells a visitor they are signed out without needing the database", async () => {
  const answer = await serve(settings)(new Request("https://planner.example/api/me"));
  expect(answer.status).toBe(401);
});

test("switches Stardust on with a gateway key, and treats an empty setting as missing", () => {
  const empty = { AI_GATEWAY_API_KEY: "", STARDUST_MODEL: "", LANGFUSE_PUBLIC_KEY: "" };
  expect(readConfig({ ...settings, ...empty }).stardust).toBeNull();
  expect(readConfig({ ...settings, ...empty, AI_GATEWAY_API_KEY: "key" }).stardust).toEqual({
    gatewayKey: "key",
    model: "vmc/stardust",
    langfuse: null,
  });
});
