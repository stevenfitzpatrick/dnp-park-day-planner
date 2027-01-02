import { type Appetite, type Instant, minutesBetween } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";
import { z } from "zod";

const KEY = "park-day-planner:appetite";
const WEARS_OFF_AFTER_MINUTES = 60;

const savedSchema = z.object({
  appetite: z.enum(["hungry", "not-hungry"]),
  saidAt: z.iso.datetime(),
});
type Saved = z.infer<typeof savedSchema>;

function load(): Saved | null {
  try {
    return savedSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null")).data ?? null;
  } catch {
    return null;
  }
}

let current = load();
const listeners = new Set<() => void>();

/** What someone last said at a mealtime, kept on this device for an hour. */
export function sayAppetite(appetite: Appetite, saidAt: Instant) {
  current = { appetite, saidAt };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // It still works until the app is closed.
  }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useAppetite(now: Instant): Appetite | null {
  const saved = useSyncExternalStore(subscribe, () => current);
  if (!saved) return null;
  const minutesAgo = minutesBetween(saved.saidAt, now);
  return minutesAgo >= 0 && minutesAgo < WEARS_OFF_AFTER_MINUTES ? saved.appetite : null;
}
