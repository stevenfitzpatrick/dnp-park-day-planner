import { z } from "zod";
import { createStore } from "@/shared/utils/store.ts";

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

const store = createStore(load());

function show(next: NextStop) {
  store.set(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // It still works until the app is closed.
  }
}

const on = (day: string) => (store.current().day === day ? store.current() : nothingOn(day));

export const nextStop = {
  choose: (entryId: string, day: string) => show({ ...on(day), entryId }),
  letGo: (entryId: string) => {
    if (store.current().entryId === entryId) show({ ...store.current(), entryId: null });
  },
  finishBooking: (id: string, day: string) => {
    const today = on(day);
    show({ ...today, finishedBookingIds: [...today.finishedBookingIds, id] });
  },
  resumeBooking: (id: string) =>
    show({
      ...store.current(),
      finishedBookingIds: store.current().finishedBookingIds.filter((other) => other !== id),
    }),
  forget: () => show(nothingOn("")),
};

export function useNextStop(day: string): NextStop {
  const saved = store.useValue();
  return saved.day === day ? saved : nothingOn(day);
}
