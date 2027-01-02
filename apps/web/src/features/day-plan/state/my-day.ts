import { minutesBetween, parisDate, toMs } from "@planner/planning-engine";
import { type DayEntry, dayEntrySchema } from "@planner/trip";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { createPersonalStore } from "@/features/trips/state/personal-store.ts";

export type { DayEntry };

const savedSchema = z.object({
  owner: z.string().nullable(),
  items: z.array(dayEntrySchema),
  unsent: z.record(z.string(), dayEntrySchema.nullable()),
});
const serverSchema = z.object({ entries: z.array(dayEntrySchema) });

const store = createPersonalStore<DayEntry[], DayEntry | null>({
  key: "park-day-planner:my-day",
  path: "/day-entries",
  none: [],
  read: (saved) => savedSchema.safeParse(saved).data ?? null,
  write: (state) => state,
  withChange: (entries, id, entry) => {
    const others = entries.filter((other) => other.id !== id);
    return entry ? [...others, entry] : others;
  },
  allAsChanges: (entries) => Object.fromEntries(entries.map((entry) => [entry.id, entry])),
  requestFor: (entry) => {
    if (!entry) return { method: "DELETE" };
    const { id: _, ...content } = entry;
    return {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(content),
    };
  },
  readAnswer: (body) => serverSchema.parse(body).entries,
});

export const myDay = {
  ...store,
  save: (entry: DayEntry) => store.change(entry.id, entry),
  remove: (id: string) => store.change(id, null),
};

export function useMyDay() {
  const { items: entries, unsent } = useSyncExternalStore(store.subscribe, store.current);
  return { entries, hasUnsent: Object.keys(unsent).length > 0 };
}

export type Addable = Pick<DayEntry, "kind" | "placeId" | "name">;

/** What one tap adds: a plan at a known time, a plan with no time yet, or something just done. */
export type When = { startsAt: string } | { someTimeOn: string; opensAt?: string } | "now";

export type Source = NonNullable<DayEntry["source"]>;

export function dayOf(when: When, today: string): string {
  if (when === "now") return today;
  return "startsAt" in when ? parisDate(when.startsAt) : when.someTimeOn;
}

export function newEntry(
  thing: Addable,
  when: When,
  now: string,
  source: Source = "manual",
): DayEntry {
  const base = { ...thing, id: crypto.randomUUID(), source };
  if (when === "now") return { ...base, day: parisDate(now), at: now, status: "done" };
  if ("someTimeOn" in when) {
    const { someTimeOn: day } = when;
    return { ...base, day, at: null, status: day < parisDate(now) ? "done" : "planned" };
  }
  const { startsAt } = when;
  const status = toMs(startsAt) <= toMs(now) ? "done" : "planned";
  return { ...base, day: parisDate(startsAt), at: startsAt, status };
}

const SAME_SHOWING_MINUTES = 30;

/** Someone can set their own time for a show, such as when to get there. */
const isForShowing = ({ at }: DayEntry, startsAt: string) =>
  at !== null && Math.abs(minutesBetween(startsAt, at)) < SAME_SHOWING_MINUTES;

export function entryMadeBy(
  entries: DayEntry[],
  { kind, placeId }: Addable,
  when: When,
  today: string,
): DayEntry | undefined {
  return entries.findLast((entry) => {
    if (entry.kind !== kind || entry.placeId !== placeId) return false;
    if (when !== "now" && "startsAt" in when) return isForShowing(entry, when.startsAt);
    return entry.day === (when === "now" ? today : when.someTimeOn);
  });
}

export const untimedPlan = (entries: DayEntry[], { kind, placeId }: Addable, today: string) =>
  entries.find(
    (entry) =>
      entry.kind === kind &&
      entry.placeId === placeId &&
      entry.day === today &&
      entry.status === "planned" &&
      entry.at === null,
  );

/** How many times each ride was ridden from one day to another. */
export function rideGoes(entries: DayEntry[], { first, last }: { first: string; last: string }) {
  const goes = new Map<string, number>();
  for (const { kind, status, day, placeId } of entries)
    if (kind === "ride" && status === "done" && day >= first && day <= last && placeId)
      goes.set(placeId, (goes.get(placeId) ?? 0) + 1);
  return goes;
}

export const doneRideIds = (entries: DayEntry[], day: string): string[] =>
  entries.flatMap((entry) =>
    entry.kind === "ride" && entry.status === "done" && entry.day === day && entry.placeId
      ? [entry.placeId]
      : [],
  );
