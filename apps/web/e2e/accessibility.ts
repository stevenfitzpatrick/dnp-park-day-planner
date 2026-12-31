import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

export const transitionsToFinish = (page: Page) =>
  page.waitForFunction(
    () =>
      !document.getAnimations().some((motion) => {
        if (motion instanceof CSSTransition) return true;
        const target = motion.effect instanceof KeyframeEffect ? motion.effect.target : null;
        const isMoving = motion.playState === "running" && motion.timeline === document.timeline;
        return isMoving && target?.getAttribute("role") === "dialog";
      }),
  );

const expectNoViolations = async (page: Page, onlyRule?: string) => {
  await transitionsToFinish(page);
  const axe = new AxeBuilder({ page });
  const { violations } = await (onlyRule ? axe.withRules(onlyRule) : axe).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
};

export const expectAccessible = async (page: Page) => {
  await expectNoViolations(page);
  const current = await page.evaluate(() =>
    matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );
  await page.emulateMedia({ colorScheme: current === "dark" ? "light" : "dark" });
  await expectNoViolations(page, "color-contrast");
  await page.emulateMedia({ colorScheme: current });
  expect(await overflow(page)).toBe(0);
};
