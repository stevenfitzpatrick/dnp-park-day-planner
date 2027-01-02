import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { sayAppetite, useAppetite } from "./appetite.ts";

const SAID_AT = "2030-01-05T11:05:00Z";

it("remembers what was said for an hour, even after the app is closed", async () => {
  const { result, rerender } = renderHook(({ now }) => useAppetite(now), {
    initialProps: { now: SAID_AT },
  });
  expect(result.current).toBeNull();
  act(() => sayAppetite("not-hungry", SAID_AT));
  expect(result.current).toBe("not-hungry");

  vi.resetModules();
  const reopened = await import("./appetite.ts");
  const later = renderHook(() => reopened.useAppetite("2030-01-05T12:04:00Z"));
  expect(later.result.current).toBe("not-hungry");

  rerender({ now: "2030-01-05T12:05:00Z" });
  expect(result.current).toBeNull();
});
