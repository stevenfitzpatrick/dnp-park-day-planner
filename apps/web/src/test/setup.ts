import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { myDay } from "@/features/day-plan/state/my-day.ts";
import { wishes } from "@/features/day-plan/state/wishes.ts";
import { nextStop } from "@/features/day-plan/utils/next-stop.ts";
import { showSchedules } from "@/features/entertainment/hooks/show-schedules.ts";
import { favourites } from "@/features/rides/state/favourites.ts";
import { resortForecast } from "@/features/weather/state/daily-forecast.ts";
import { resortWeather } from "@/features/weather/state/weather.ts";
import { forgetMonthsOfParkHours } from "@/services/themeparks/day-times.ts";
import { earlyRideHours } from "@/services/themeparks/early-ride-hours.ts";
import { parkHours } from "@/services/themeparks/park-hours.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { restaurantHours, restaurantList } from "@/services/themeparks/restaurants.ts";
import { forgetRideHours } from "@/services/themeparks/ride-hours.ts";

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
  wishes.forget();
  nextStop.forget();
  delete document.documentElement.dataset.theme;
});
