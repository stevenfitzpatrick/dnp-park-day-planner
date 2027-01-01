import { expect, it } from "vitest";
import { countdownTiles } from "./countdown-pages.ts";

const pagesShown = (sleeps: number) =>
  countdownTiles(sleeps).map(({ digit, turns }) => [
    ...turns.map(({ turn, from, to }) => `${turn}:${from}${to}`),
    digit,
  ]);

it.each([
  [55, [["0"], ["5"], ["0:87", "1:76", "2:65", "5"]]],
  [58, [["0"], ["1:65", "5"], ["0:10", "1:09", "2:98", "8"]]],
  [1, [["0"], ["0"], ["0:43", "1:32", "2:21", "1"]]],
  [
    99,
    [
      ["2:10", "0"],
      ["2:09", "9"],
      ["0:21", "1:10", "2:09", "9"],
    ],
  ],
  [
    999,
    [
      ["2:09", "9"],
      ["2:09", "9"],
      ["0:21", "1:10", "2:09", "9"],
    ],
  ],
  [1000, [["1"], ["0"], ["0"], ["0:32", "1:21", "2:10", "0"]]],
])("turns only the tiles that change on the way to %i", (sleeps, pages) => {
  expect(pagesShown(sleeps)).toEqual(pages);
});
