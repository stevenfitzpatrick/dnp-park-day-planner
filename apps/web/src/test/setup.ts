import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { resortForecast } from "../state/daily-forecast.ts";
import { forgetMonthsOfParkHours } from "../state/day-times.ts";
import { earlyRideHours } from "../state/early-ride-hours.ts";
import { favourites } from "../state/favourites.ts";
import { myDay } from "../state/my-day.ts";
import { parkHours } from "../state/park-hours.ts";
import { resortLive } from "../state/resort-live.ts";
import { restaurantHours, restaurantList } from "../state/restaurants.ts";
import { forgetRideHours } from "../state/ride-hours.ts";
import { showSchedules } from "../state/show-schedules.ts";
import { resortWeather } from "../state/weather.ts";

class EverythingOnScreen implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "";
  readonly scrollMargin = "";
  readonly thresholds = [];
  readonly #report: IntersectionObserverCallback;
  constructor(report: IntersectionObserverCallback) {
    this.#report = report;
  }
  observe(target: Element) {
    const box = target.getBoundingClientRect();
    this.#report(
      [
        {
          target,
          isIntersecting: true,
          intersectionRatio: 1,
          boundingClientRect: box,
          intersectionRect: box,
          rootBounds: null,
          time: 0,
        },
      ],
      this,
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

class SizesNeverChange implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const openPopups = document.createElement("style");
openPopups.textContent = "[popover] { display: block !important }";
document.head.append(openPopups);

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", SizesNeverChange);
  vi.stubGlobal("IntersectionObserver", EverythingOnScreen);
  vi.stubGlobal("matchMedia", (query: string) =>
    Object.assign(new EventTarget(), { matches: query.includes("reduced-motion: reduce") }),
  );
  vi.stubGlobal("fetch", () => Promise.reject(new Error("Tests have no network")));
});

afterEach(() => {
  cleanup();
  parkHours.forget();
  earlyRideHours.forget();
  forgetMonthsOfParkHours();
  showSchedules.forget();
  restaurantHours.forget();
  restaurantList.forget();
  resortLive.forget();
  resortWeather.forget();
  resortForecast.forget();
  forgetRideHours();
  localStorage.clear();
  sessionStorage.clear();
  favourites.forget();
  myDay.forget();
  delete document.documentElement.dataset.theme;
});
