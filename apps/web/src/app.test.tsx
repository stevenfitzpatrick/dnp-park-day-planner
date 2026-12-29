import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";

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

describe("Now", () => {
  it("shows the worked example and says the data is a sample", async () => {
    open("/app");
    await answer("Try It's a Small World");
    expect(screen.getByText("Sample data, not live")).toBeVisible();
    expect(screen.getByText("in 1 h", { exact: false })).toBeVisible();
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
