import { afterEach, describe, expect, it } from "vitest";
import { countVisits } from "./analytics.ts";

const counter = () => document.head.querySelector('script[src="/_vercel/insights/script.js"]');

describe("Visit counting", () => {
  afterEach(() => counter()?.remove());

  it("runs on the live site", () => {
    countVisits("production");
    expect(counter()).not.toBeNull();
  });

  it.each(["preview", "development", ""])("stays off when the deployment is '%s'", (deployment) => {
    countVisits(deployment);
    expect(counter()).toBeNull();
  });
});
