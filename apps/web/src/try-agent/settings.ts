import { useSyncExternalStore } from "react";
import { z } from "zod";

/** Never in a live build: the whole try-out is left out of production and of the unit tests. */
export const isTryOut = import.meta.env.DEV && import.meta.env.MODE !== "test";

const KEY = "park-day-planner:try-agent";

const settingsSchema = z.object({
  look: z.enum(["1", "2", "3", "4", "5"]),
  isAfternoon: z.boolean(),
  hasSignal: z.boolean(),
  isSetUp: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;
export type Look = Settings["look"];

const atFirst: Settings = { look: "1", isAfternoon: true, hasSignal: true, isSetUp: false };

function load(): Settings {
  try {
    return (
      settingsSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null")).data ?? atFirst
    );
  } catch {
    return atFirst;
  }
}

let settings = load();
const listeners = new Set<() => void>();

export const tryOut = {
  current: () => settings,
  change: (changes: Partial<Settings>) => {
    settings = { ...settings, ...changes };
    localStorage.setItem(KEY, JSON.stringify(settings));
    for (const listener of listeners) listener();
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export const useTryOut = () => useSyncExternalStore(tryOut.subscribe, tryOut.current);

export const useLook = (): Look | null => {
  const { look } = useTryOut();
  return isTryOut ? look : null;
};
