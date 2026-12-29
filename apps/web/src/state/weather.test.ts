import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWeatherStore, parseWeather } from "./weather.ts";

const NOW = Date.UTC(2030, 0, 5, 12);
const MINUTE = 60_000;
const response = (changes: object = {}) => ({
  current: {
    time: Date.now() / 1000,
    temperature_2m: 6.6,
    weather_code: 3,
    is_day: 1,
    wind_speed_10m: 12,
    ...changes,
  },
});

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("reading the weather", () => {
  it("understands a normal answer", () => {
    expect(parseWeather(response(), NOW)).toEqual({
      status: "known",
      sky: "cloudy",
      isDay: true,
      windy: false,
      temperatureC: 6.6,
      measuredAt: NOW,
    });
  });

  it.each([
    [28.9, false],
    [29, true],
    [null, null],
    [undefined, null],
  ])("reads a wind of %s km/h as windy: %s", (wind_speed_10m, windy) => {
    expect(parseWeather(response({ wind_speed_10m }), NOW)).toMatchObject({ sky: "cloudy", windy });
  });

  it.each([
    ["a missing temperature", { temperature_2m: null }],
    ["a code we do not know", { weather_code: 42 }],
    ["a missing day or night", { is_day: null }],
    ["a reading over an hour old", { time: (NOW - 61 * MINUTE) / 1000 }],
  ])("calls it unknown when there is %s", (_, changes) => {
    expect(parseWeather(response(changes), NOW)).toEqual({ status: "unknown" });
  });

  it("calls an error message unknown", () => {
    expect(parseWeather({ error: true, reason: "Limit" }, NOW)).toEqual({ status: "unknown" });
  });
});

describe("keeping the weather current", () => {
  const network = vi.fn<() => Promise<Response>>();
  const works = () => network.mockImplementation(async () => Response.json(response()));
  const fails = () => network.mockImplementation(async () => new Response("{}", { status: 429 }));
  const pass = (minutes: number) => vi.advanceTimersByTimeAsync(minutes * MINUTE);
  const showPage = (state: DocumentVisibilityState) => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
    document.dispatchEvent(new Event("visibilitychange"));
  };
  let stop = () => {};
  const watch = () => {
    const store = createWeatherStore();
    stop = store.subscribe(() => {});
    return store;
  };

  beforeEach(() => {
    network.mockReset();
    vi.stubGlobal("fetch", network);
  });
  afterEach(() => stop());

  it("starts by checking, then refreshes every 15 minutes", async () => {
    works();
    const store = watch();
    expect(store.current().status).toBe("checking");
    await pass(0);
    expect(store.current().status).toBe("known");
    await pass(14);
    expect(network).toHaveBeenCalledTimes(1);
    await pass(1);
    expect(network).toHaveBeenCalledTimes(2);
  });

  it("keeps a recent reading through a failure, but not for over an hour", async () => {
    works();
    const store = watch();
    await pass(0);
    fails();
    await pass(55);
    expect(store.current().status).toBe("known");
    await pass(10);
    expect(store.current().status).toBe("unknown");
    works();
    await pass(5);
    expect(store.current().status).toBe("known");
  });

  it("asks nothing while the page is hidden, and catches up when it is shown", async () => {
    works();
    const store = watch();
    await pass(0);
    showPage("hidden");
    await pass(120);
    expect(network).toHaveBeenCalledTimes(1);
    showPage("visible");
    expect(store.current().status).toBe("unknown");
    await pass(0);
    expect(network).toHaveBeenCalledTimes(2);
    expect(store.current().status).toBe("known");
  });

  it("stops asking when nothing is showing the weather", async () => {
    works();
    watch();
    await pass(0);
    stop();
    await pass(60);
    expect(network).toHaveBeenCalledTimes(1);
  });

  it("keeps its answer between screens, and asks again only when it is due", async () => {
    works();
    const store = watch();
    await pass(0);
    stop();
    await pass(5);
    stop = store.subscribe(() => {});
    expect(store.current().status).toBe("known");
    await pass(9);
    expect(network).toHaveBeenCalledTimes(1);
    await pass(1);
    expect(network).toHaveBeenCalledTimes(2);
  });

  it("asks at once when told to, unless the answer is under a minute old", async () => {
    works();
    const store = watch();
    await pass(0);
    expect(await store.refreshNow()).toBe("already-recent");
    expect(network).toHaveBeenCalledTimes(1);
    await pass(1);
    expect(await store.refreshNow()).toBe("updated");
    expect(network).toHaveBeenCalledTimes(2);
    await pass(14);
    expect(network).toHaveBeenCalledTimes(2);
    await pass(1);
    expect(network).toHaveBeenCalledTimes(3);
  });

  it("shares one request between an automatic refresh and a manual one", async () => {
    works();
    const store = watch();
    expect(await store.refreshNow()).toBe("updated");
    expect(network).toHaveBeenCalledTimes(1);
  });

  it("keeps the last answer when a manual refresh fails, and can be tried again", async () => {
    works();
    const store = watch();
    await pass(1);
    fails();
    expect(await store.refreshNow()).toBe("failed");
    expect(store.current().status).toBe("known");
    works();
    await pass(1);
    expect(await store.refreshNow()).toBe("updated");
  });

  it("asks again when the first screen closed before an answer came", async () => {
    works();
    const store = watch();
    stop();
    stop = store.subscribe(() => {});
    await pass(0);
    expect(store.current().status).toBe("known");
  });
});
