import { renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { laterModule, useLaterModule } from "./use-later-module.ts";

it("tries a failed download again the next time it is needed", async () => {
  const load = vi
    .fn<() => Promise<{ name: string }>>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ name: "menu" });
  const menu = laterModule(load);

  const first = renderHook(() => useLaterModule(menu));
  await waitFor(() => expect(first.result.current.isLoading).toBe(false));
  expect(first.result.current.loaded).toBeNull();
  first.unmount();

  const second = renderHook(() => useLaterModule(menu));
  await waitFor(() => expect(second.result.current.loaded).toEqual({ name: "menu" }));
  expect(load).toHaveBeenCalledTimes(2);
});
