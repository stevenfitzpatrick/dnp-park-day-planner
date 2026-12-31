import { useSyncExternalStore } from "react";
import { z } from "zod";

const KEY = "park-day-planner:next-stop";

const nextStopSchema = z.object({
  day: z.string(),
  /** The entry in Your day that someone said "Let's go" to. */
  entryId: z.string().nullable(),
  /** Bookings ticked off before their time was up. */
  finishedBookingIds: z.array(z.string()),
});
export type NextStop = z.infer<typeof nextStopSchema>;

const nothingOn = (day: string): NextStop => ({ day, entryId: null, finishedBookingIds: [] });

function load(): NextStop {
  try {
    const saved = nextStopSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return saved.data ?? nothingOn("");
  } catch {
    return nothingOn("");
  }
}

let current = load();
const listeners = new Set<() => void>();

function show(next: NextStop) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // It still works until the app is closed.
  }
  for (const listener of listeners) listener();
}

const on = (day: string) => (current.day === day ? current : nothingOn(day));

export const nextStop = {
  choose: (entryId: string, day: string) => show({ ...on(day), entryId }),
  letGo: (entryId: string) => {
    if (current.entryId === entryId) show({ ...current, entryId: null });
  },
  finishBooking: (id: string, day: string) => {
    const today = on(day);
    show({ ...today, finishedBookingIds: [...today.finishedBookingIds, id] });
  },
  resumeBooking: (id: string) =>
    show({
      ...current,
      finishedBookingIds: current.finishedBookingIds.filter((other) => other !== id),
    }),
  forget: () => show(nothingOn("")),
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useNextStop(day: string): NextStop {
  const saved = useSyncExternalStore(subscribe, () => current);
  return saved.day === day ? saved : nothingOn(day);
}
