import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { currentMinute, onEachMinute } from "./clock.ts";

beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2030, 0, 5, 12, 0, 40) });
});
afterEach(() => {
  vi.useRealTimers();
});

it("ticks exactly as each minute starts, until stopped", () => {
  const ticks: string[] = [];
  const stop = onEachMinute(() => ticks.push(new Date(currentMinute()).toISOString()));
  vi.advanceTimersByTime(19_000);
  expect(ticks).toEqual([]);
  vi.advanceTimersByTime(61_000);
  expect(ticks).toEqual(["2030-01-05T12:01:00.000Z", "2030-01-05T12:02:00.000Z"]);
  stop();
  vi.advanceTimersByTime(300_000);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(ticks).toHaveLength(2);
});

it("catches up when the page is shown again", () => {
  const tick = vi.fn();
  const stop = onEachMinute(tick);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(tick).toHaveBeenCalledTimes(1);
  stop();
});
