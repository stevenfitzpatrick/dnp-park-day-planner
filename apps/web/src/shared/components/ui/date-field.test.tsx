import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { DateRangeField } from "./date-field.tsx";

it("remembers the arrival day after the calendar is closed and opened again", async () => {
  const user = userEvent.setup();
  render(
    <DateRangeField
      label="Dates"
      startLabel="Arrive"
      endLabel="Leave"
      hint="Pick arrival"
      endHint="Now pick departure"
      summarise={({ first, last }) => `${first} to ${last}`}
      problem="Check the dates"
      value={null}
      min="2030-07-01"
      maxDays={14}
      onChange={() => {}}
    />,
  );
  const opener = screen.getByRole("button", { name: "Open the calendar for Dates" });
  await user.click(opener);
  await screen.findByRole("grid", { hidden: true });
  const day = document.querySelector<HTMLElement>('[data-value="2030-07-10"]');
  if (!day) throw new Error("No day");
  fireEvent.click(day);
  await user.click(opener);
  expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
  await user.click(opener);
  expect(await screen.findByText("2030-07-01 to 2030-07-10")).toBeInTheDocument();
  expect(screen.queryByText("Pick arrival")).toBeNull();
});
