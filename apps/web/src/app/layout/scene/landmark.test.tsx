import { render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

const openPage = async (chance: number) => {
  vi.resetModules();
  vi.spyOn(Math, "random").mockReturnValue(chance);
  const { Landmark } = await import("./landmark.tsx");
  return (visitors: boolean) => render(<Landmark visitors={visitors} />).container;
};

test.each([
  [0, "thunder"],
  [0.5, "ice-mountain"],
  [0.999, "pirates"],
])("a page load that draws %s shows %s until the next load", async (chance, scene) => {
  const show = await openPage(chance);
  vi.spyOn(Math, "random").mockReturnValue(0.4);
  for (const container of [show(true), show(true)]) {
    expect(container.querySelectorAll(".landmark")).toHaveLength(1);
    expect(container.querySelector(`.${scene}`)).toBeInTheDocument();
  }
});

test("the mine train stops running once the parks are asleep", async () => {
  const show = await openPage(0);
  expect(show(true).querySelectorAll(".mine-car")).toHaveLength(4);
  expect(show(false).querySelectorAll(".mine-car")).toHaveLength(0);
});
