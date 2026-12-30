import { expect, test } from "vitest";
import { readConfig } from "./config.ts";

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
