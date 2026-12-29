import { expect, it } from "vitest";
import { afterScroll, type TabBar } from "./tab-bar.ts";

const scroll = (...stops: number[]) =>
  stops.reduce<TabBar>((bar, y) => afterScroll(bar, { y, end: 2000 }), {
    shrunk: false,
    turnedAt: 0,
  }).shrunk;

it("shrinks on the way down and opens on the way up", () => {
  expect(scroll(100, 200)).toBe(true);
  expect(scroll(100, 200, 150)).toBe(false);
});

it("ignores a small wobble in either direction", () => {
  expect(scroll(500, 490, 505)).toBe(true);
  expect(scroll(500, 400, 410)).toBe(false);
});

it("adds up slow scrolling", () => {
  expect(scroll(500, 490, 480, 470)).toBe(false);
  expect(scroll(500, 400, 410, 420, 430)).toBe(true);
});

it("is open at the top and the end, even when the page bounces past them", () => {
  expect(scroll(500, 10)).toBe(false);
  expect(scroll(500, -60)).toBe(false);
  expect(scroll(500, 1990)).toBe(false);
  expect(scroll(500, 2080)).toBe(false);
});
