import { expect, it } from "vitest";
import { findByName } from "./place-search.ts";

const places = ["Example Café Hyper", "Chez Rémy", "Big Café", "Peter’s Flight"].map((name) => ({
  name,
}));
const found = (query: string) => findByName(places, query).map(({ name }) => name);

it("ignores accents, apostrophes and capitals", () => {
  expect(found("remy")).toEqual(["Chez Rémy"]);
  expect(found("peter's")).toEqual(["Peter’s Flight"]);
});

it("finds every word in any order, with names that start that way first", () => {
  expect(found("cafe hyper")).toEqual(["Example Café Hyper"]);
  expect(found("big")).toEqual(["Big Café"]);
  expect(findByName([{ name: "The Big One" }, { name: "Big Two" }], "big")[0]?.name).toBe(
    "Big Two",
  );
  expect(found("  ")).toEqual([]);
});
