import { type DayMark, dayMarkSchema } from "@planner/trip";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { createPersonalStore } from "@/features/trips/state/personal-store.ts";

export type NextStop = {
  day: string;
  /** The entry in Your day that someone said "Let's go" to. */
  entryId: string | null;
  /** Bookings ticked off before their time was up. */
  finishedBookingIds: string[];
};

const markSchema = dayMarkSchema.extend({ id: z.string() });
type Mark = z.infer<typeof markSchema>;

const savedSchema = z.object({
  owner: z.string().nullable(),
  items: z.array(markSchema),
  unsent: z.record(z.string(), markSchema.nullable()),
});
const serverSchema = z.object({ marks: z.array(markSchema) });

const store = createPersonalStore<Mark[], Mark | null>({
  key: "park-day-planner:day-marks",
  path: "/day-marks",
  none: [],
  read: (saved) => savedSchema.safeParse(saved).data ?? null,
  write: (state) => state,
  withChange: (marks, id, mark) => {
    const others = marks.filter((other) => other.id !== id);
    return mark ? [...others, mark] : others;
  },
  allAsChanges: (marks) => Object.fromEntries(marks.map((mark) => [mark.id, mark])),
  requestFor: (mark) => {
    if (!mark) return { method: "DELETE" };
    const { id: _, ...content } = mark;
    return {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(content),
    };
  },
  readAnswer: (body) => serverSchema.parse(body).marks,
});

const save = (id: string, mark: DayMark) => store.change(id, { id, ...mark });

export const nextStop = {
  choose: (entryId: string, day: string) => save(day, { day, kind: "next-stop", ref: entryId }),
  letGo: (entryId: string) => {
    for (const { id, kind, ref } of store.current().items)
      if (kind === "next-stop" && ref === entryId) store.change(id, null);
  },
  finishBooking: (bookingId: string, day: string) =>
    save(bookingId, { day, kind: "finished-booking", ref: bookingId }),
  resumeBooking: (bookingId: string) => store.change(bookingId, null),
  forget: store.forget,
};

function on(marks: Mark[], day: string): NextStop {
  const today = marks.filter((mark) => mark.day === day);
  return {
    day,
    entryId: today.find(({ kind }) => kind === "next-stop")?.ref ?? null,
    finishedBookingIds: today.flatMap(({ kind, ref }) =>
      kind === "finished-booking" ? [ref] : [],
    ),
  };
}

export const useNextStopSync = () => {
  useSyncExternalStore(store.subscribe, () => null);
};

export function useHasUnsentMarks(): boolean {
  const { unsent } = useSyncExternalStore(store.subscribe, store.current);
  return Object.keys(unsent).length > 0;
}

export function useNextStop(day: string): NextStop {
  const { items } = useSyncExternalStore(store.subscribe, store.current);
  return on(items, day);
}
