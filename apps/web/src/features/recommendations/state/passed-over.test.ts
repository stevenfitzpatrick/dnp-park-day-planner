import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { passedOver, usePassedOver } from "./passed-over.ts";

it("passes an idea over again after its hour has run out", () => {
  const hour = 60 * 60_000;
  const { result, rerender } = renderHook((now) => usePassedOver(now), { initialProps: 0 });
  act(() => passedOver.replace(["dumbo"], 0));
  rerender(2 * hour);
  expect(result.current).toEqual([]);
  act(() => passedOver.replace(["dumbo"], 2 * hour));
  expect(result.current).toEqual(["dumbo"]);
});
