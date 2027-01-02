import { type Appetite, type Instant, minutesBetween } from "@planner/planning-engine";
import { z } from "zod";
import { createStore } from "@/shared/utils/store.ts";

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

const appetiteStore = createStore(load());

/** What someone last said at a mealtime, kept on this device for an hour. */
export function sayAppetite(appetite: Appetite, saidAt: Instant) {
  const said = { appetite, saidAt };
  appetiteStore.set(said);
  try {
    localStorage.setItem(KEY, JSON.stringify(said));
  } catch {
    // It still works until the app is closed.
  }
}

export function useAppetite(now: Instant): Appetite | null {
  const saved = appetiteStore.useValue();
  if (!saved) return null;
  const minutesAgo = minutesBetween(saved.saidAt, now);
  return minutesAgo >= 0 && minutesAgo < WEARS_OFF_AFTER_MINUTES ? saved.appetite : null;
}
