import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { ShowName } from "./show-name.tsx";

it("leaves the sponsor off a show's name", () => {
  const { container } = render(
    <ShowName code="unlisted" name="Example Lights presented by Someone" />,
  );
  expect(container.textContent).toBe("Example Lights");
});
