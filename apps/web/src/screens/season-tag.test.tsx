import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SeasonTag } from "./season-tag.tsx";

afterEach(() => {
  vi.useRealTimers();
});

it.each([
  ["2026-10-31T12:00:00Z", "Disney Halloween Festival until 1 Nov"],
  ["2027-01-06T22:59:00Z", "Disney Enchanted Christmas until 6 Jan"],
  ["2027-01-06T23:00:00Z", ""],
  ["2027-04-12T12:00:00Z", "35 Years of Disneyland Paris"],
])("at %s the Now screen says '%s'", (now, words) => {
  vi.useFakeTimers({ now: Date.parse(now) });
  const { container } = render(<SeasonTag />);
  expect(container.textContent).toBe(words);
  cleanup();
});
