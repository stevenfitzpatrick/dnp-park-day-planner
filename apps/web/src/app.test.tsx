import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import { loadTrip } from "./state/storage.ts";

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

const open = (path: string) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return userEvent.setup();
};
const answer = (name: string | RegExp) => screen.findByRole("heading", { level: 2, name });

describe("Stars", () => {
  it("can be paused, and stay paused on the next visit", async () => {
    const user = open("/app");
    await user.click(await screen.findByRole("button", { name: "Pause the stars" }));
    expect(screen.getByRole("button", { name: "Play the stars" })).toBeVisible();
    cleanup();
    open("/today");
    expect(await screen.findByRole("button", { name: "Play the stars" })).toBeVisible();
  });
});

describe("Now", () => {
  it("shows the worked example and says the data is a sample", async () => {
    open("/app");
    await answer("Try It's a Small World");
    expect(screen.getByText("Sample data, not live")).toBeVisible();
    const header = within(screen.getByRole("banner"));
    expect(header.getByText("in 1 h", { exact: false })).toBeVisible();
    expect(screen.getByText(/Not affiliated with Disney/)).toBeVisible();
  });

  it("shows the rest of the day under the answer", async () => {
    open("/app");
    await answer("The rest of your day");
    for (const name of ["Your bookings", "Park times", "Show times"]) await answer(name);
  });

  it("cycles alternatives and moves focus to the new answer", async () => {
    const user = open("/app");
    await user.click(screen.getByRole("button", { name: "Show another" }));
    expect(await answer("Try Dumbo")).toHaveFocus();
  });

  it("supports a break and coming back", async () => {
    const user = open("/app");
    await user.click(screen.getByRole("button", { name: "Take a break" }));
    await answer("Take a break");
    await user.click(screen.getByRole("button", { name: "Back to ideas" }));
    await answer("Try It's a Small World");
  });
});

describe("Playground", () => {
  it("changes the shared answer when a ride closes", async () => {
    const user = open("/playground");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "It's a Small World status" }),
      "Closed",
    );
    expect(within(screen.getByLabelText("Current answer")).getByText("Try Dumbo")).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Now" }));
    await answer("Try Dumbo");
  });

  it("does not promise times when the wait feed fails", async () => {
    const user = open("/playground");
    await user.click(screen.getByRole("switch", { name: "Wait feed working" }));
    expect(screen.getByLabelText("Current answer")).toHaveTextContent(
      "Wait times are unknown right now",
    );
  });
});

describe("Trip", () => {
  const height = () => screen.getByRole("textbox", { name: "Child 2 (cm)" });

  it("rejects an impossible height and treats it as unknown", async () => {
    const user = open("/trip");
    await user.clear(height());
    await user.type(height(), "1100");
    await user.tab();
    expect(height()).toHaveValue("1100");
    expect(height()).toBeInvalid();
    expect(height()).toHaveAccessibleDescription("Not used. Enter a number from 50 to 220.");
    expect(loadTrip().party.at(-1)?.heightCm).toBeNull();

    await user.clear(height());
    await user.type(height(), "112{Enter}");
    expect(height()).toBeValid();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(loadTrip().party.at(-1)?.heightCm).toBe(112);
  });

  it("stops stepping at the limits and starts from one when empty", async () => {
    const user = open("/trip");
    await user.clear(height());
    await user.type(height(), "220{Enter}{ArrowUp}");
    expect(height()).toHaveValue("220");
    await user.clear(height());
    await user.tab();
    await user.click(screen.getByRole("button", { name: "Increase Child 2" }));
    expect(height()).toHaveValue("50");
    expect(loadTrip().party.at(-1)?.heightCm).toBe(50);
  });

  it("clears a rejected number on reset", async () => {
    const user = open("/trip");
    const queue = () => screen.getByRole("textbox", { name: "Longest queue (min)" });
    await user.clear(queue());
    await user.type(queue(), "999{Enter}");
    expect(queue()).toBeInvalid();
    await user.click(screen.getByRole("button", { name: "Reset to the sample trip" }));
    expect(queue()).toBeValid();
    expect(queue()).toHaveValue("30");
  });
});

describe("Today", () => {
  it("lists both parks, countdowns, shows and closures", () => {
    open("/today");
    expect(screen.getByText("Disneyland Park")).toBeVisible();
    expect(screen.getByText("Disney Adventure World")).toBeVisible();
    expect(screen.getByText("in 4 h 45 min")).toBeVisible();
    expect(screen.getByText("13:30, 16:00")).toBeVisible();
    expect(screen.getByText("Crush's Coaster")).toBeVisible();
    expect(screen.getByText("Temporarily down")).toBeVisible();
    expect(screen.getByText("Status unknown")).toBeVisible();
  });
});
