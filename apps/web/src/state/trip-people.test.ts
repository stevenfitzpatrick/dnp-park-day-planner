import { expect, it } from "vitest";
import { readEmail } from "./trip-people.ts";

it("tidies an address and refuses anything that isn't one", () => {
  expect(readEmail("  Sam@Example.com ")).toBe("sam@example.com");
  expect(readEmail("sam@")).toBeNull();
  expect(readEmail("")).toBeNull();
});
