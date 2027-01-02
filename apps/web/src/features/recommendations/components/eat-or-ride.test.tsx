import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { Decision } from "../utils/whats-next.ts";
import { EatOrRide } from "./eat-or-ride.tsx";

const show = (kind: "show" | "parade" | "fireworks"): Decision => ({
  kind: "performance",
  startsInMinutes: 15,
  performance: {
    id: "a",
    name: "Example",
    kind,
    parkId: "disneyland-park",
    startsAt: "2030-01-05T11:45:00Z",
    isLastToday: false,
  },
});
const meal: Decision = {
  kind: "meal",
  meal: "lunch",
  restaurant: {
    id: "counter",
    name: "Counter",
    parkId: "disneyland-park",
    areaId: null,
    service: "counter",
    closesAt: "2030-01-05T20:00:00Z",
    adultPriceFrom: 10.5,
  },
};

it.each([
  [meal, "Hungry? Eat instead Counter €10.50+ per adult", "hungry"],
  [show("show"), "Not hungry? See a show instead Example 12:45 start", "not-hungry"],
  [show("parade"), "Not hungry? See the parade instead Example 12:45 start", "not-hungry"],
  [show("fireworks"), "Not hungry? See the fireworks instead Example 12:45 start", "not-hungry"],
])("says what the other choice is, and passes on the answer", async (instead, name, appetite) => {
  const onSay = vi.fn();
  render(<EatOrRide instead={instead} onSay={onSay} />);
  await userEvent.click(screen.getByRole("button", { name }));
  expect(onSay).toHaveBeenCalledWith(appetite);
});
