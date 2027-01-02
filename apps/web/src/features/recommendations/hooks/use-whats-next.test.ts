import { type Decision, recommend } from "@planner/planning-engine";
import { referencePreferences, referenceSnapshot } from "@planner/planning-engine/fixtures";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TripProvider } from "@/features/trips/state/trip-context.tsx";
import { whatsNext } from "../utils/whats-next.ts";
import { useWhatsNext } from "./use-whats-next.ts";

const menus = vi.hoisted(() => ({ isLoading: true }));
vi.mock("@/features/dining/hooks/use-menus.ts", () => ({
  useMenus: () => ({ menus: null, ...menus }),
}));
vi.mock("../utils/whats-next.ts", () => ({ whatsNext: vi.fn() }));

const NOW = "2030-01-05T11:30:00Z";
const lunch: Decision = {
  kind: "meal",
  meal: "lunch",
  restaurant: {
    id: "counter",
    name: "Counter",
    parkId: "disneyland-park",
    areaId: null,
    service: "counter",
    closesAt: "2030-01-05T20:00:00Z",
    adultPriceFrom: null,
  },
};

const suggesting = (decision: Decision) => {
  vi.mocked(whatsNext).mockReturnValue({
    id: "suggested",
    dayItemId: null,
    passOverNext: [],
    instead: null,
    headline: "",
    body: "",
    result: { ...recommend(referenceSnapshot, referencePreferences), decision },
  });
  return renderHook(() => useWhatsNext(NOW), { wrapper: TripProvider });
};

afterEach(() => {
  menus.isLoading = true;
  vi.mocked(whatsNext).mockReset();
});

it("suggests a ride without waiting for the menus", async () => {
  const { result } = suggesting({ kind: "waits-unknown", options: [] });
  await waitFor(() => expect(result.current.next?.id).toBe("suggested"));
  expect(result.current.isChecking).toBe(false);
});

it("holds a meal back until its price has loaded", async () => {
  const { result, rerender } = suggesting(lunch);
  await waitFor(() => expect(whatsNext).toHaveBeenCalled());
  expect(result.current).toEqual({ next: null, isChecking: true });
  menus.isLoading = false;
  rerender();
  expect(result.current.next?.id).toBe("suggested");
});
