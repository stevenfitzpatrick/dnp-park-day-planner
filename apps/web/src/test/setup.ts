import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { parkHours } from "../state/park-hours.ts";
import { resortLive } from "../state/resort-live.ts";
import { forgetRideHours } from "../state/ride-hours.ts";
import { resortWeather } from "../state/weather.ts";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => new EventTarget());
  vi.stubGlobal("fetch", () => Promise.reject(new Error("Tests have no network")));
});

afterEach(() => {
  cleanup();
  parkHours.forget();
  resortLive.forget();
  resortWeather.forget();
  forgetRideHours();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});
