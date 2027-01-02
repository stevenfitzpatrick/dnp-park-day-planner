import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetAccount } from "@/features/auth/state/account.ts";
import { TripProvider } from "@/features/trips/state/trip-context.tsx";
import { sampleTrip } from "@/features/trips/utils/trip.ts";
import { saveTrip } from "@/features/trips/utils/trip-storage.ts";
import { wishes } from "../state/wishes.ts";
import { RideChoice } from "./ride-choice.tsx";

const thing = {
  kind: "ride",
  placeId: "3f7f1f0c-5d0a-4a52-9d53-0d6b8a3f2c11",
  name: "Example Coaster",
} as const;

function openOnTrip(first: string, last: string) {
  saveTrip({ ...sampleTrip, plan: { ...sampleTrip.plan, dates: { first, last } } });
  render(
    <TripProvider>
      <RideChoice thing={thing} when="now" onAdded={() => {}} />
    </TripProvider>,
  );
}
const choices = () => screen.getAllByRole("button").map(({ textContent }) => textContent);

describe("RideChoice", () => {
  beforeEach(() => {
    forgetAccount();
    vi.setSystemTime("2030-07-05T09:15:00Z");
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("names today's list, and asks for no day, when the trip is only today", () => {
    openOnTrip("2030-07-05", "2030-07-05");
    expect(choices()).toEqual([
      "Add to today’s wish list We’ll suggest it when the queue is good",
      "Just been on it Goes in your day as done at 11:15",
    ]);
  });

  it("offers another day on a longer trip, one step further in", async () => {
    openOnTrip("2030-07-05", "2030-07-06");
    await userEvent.click(screen.getByRole("button", { name: /^Add for another day/ }));
    expect(screen.getByRole("heading", { name: "Which day’s wish list?" })).toHaveFocus();
    expect(choices()).toEqual(["Sat 6 July", "Any day"]);
    await userEvent.click(screen.getByRole("button", { name: "Sat 6 July" }));
    expect(wishes.current().items).toMatchObject([{ rideId: thing.placeId, day: "2030-07-06" }]);
  });

  it.each([
    ["2030-07-08", "2030-07-08", "Add to Monday’s wish list"],
    ["2030-07-08", "2030-07-09", "Add to your trip’s wish list"],
  ])("never says today before a trip from %s to %s", (first, last, title) => {
    openOnTrip(first, last);
    expect(choices()[0]).toContain(title);
  });
});
