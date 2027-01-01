import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { ConfirmButton } from "./confirm-button.tsx";

it("waits for the work, says when it failed, and closes once it worked", async () => {
  const user = userEvent.setup();
  const answers: ((worked: boolean) => void)[] = [];
  render(
    <ConfirmButton
      label="Delete this trip"
      title="Delete this trip?"
      description="This can't be undone."
      confirmLabel="Delete"
      workingLabel="Deleting…"
      problem="We couldn't delete it."
      onConfirm={() => new Promise((resolve) => answers.push(resolve))}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Delete this trip" }));
  const question = within(screen.getByRole("alertdialog"));
  await user.click(question.getByRole("button", { name: "Delete" }));
  await user.click(question.getByRole("button", { name: "Deleting…" }));
  await user.keyboard("{Escape}");
  expect(answers).toHaveLength(1);

  answers[0]?.(false);
  await waitFor(() =>
    expect(question.getByRole("alert")).toHaveTextContent("We couldn't delete it."),
  );
  await user.click(question.getByRole("button", { name: "Delete" }));
  expect(question.getByRole("alert")).toBeEmptyDOMElement();
  answers[1]?.(true);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});
