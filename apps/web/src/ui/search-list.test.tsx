import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { MatchedText } from "./search-list.tsx";

const marked = (text: string, query: string) => {
  const { container } = render(<MatchedText text={text} query={query} />);
  expect(container).toHaveTextContent(text);
  return [...container.querySelectorAll("mark")].map((mark) => mark.textContent);
};

it("marks each typed word, whatever the accents or order", () => {
  expect(marked("Bistrot Chez Rémy", "remy bis")).toEqual(["Bis", "Rémy"]);
  expect(marked("Big Thunder Mountain", "thun hund")).toEqual(["Thund"]);
  expect(marked("Big Thunder Mountain", "")).toEqual([]);
});
