import { parisDate, parisTimeToInstant } from "@planner/planning-engine";
import { currentMinute, useToday } from "../state/clock.ts";
import {
  type Addable,
  type DayEntry,
  entryMadeBy,
  myDay,
  newEntry,
  useMyDay,
  type When,
} from "../state/my-day.ts";
import { nextStop } from "../state/next-stop.ts";
import { rememberAskedToStartTrip } from "../state/storage.ts";
import type { Idea } from "./helper.ts";

const thingFor = ({ kind, placeId, name }: Idea): Addable => ({ kind, placeId, name });
const whenFor = ({ startsAt }: Idea, today: string): When =>
  startsAt ? { startsAt } : { someTimeOn: today };

const timeNow = () => new Date(currentMinute()).toISOString();

/** Adds quietly: the card itself says so and offers Undo, so no message covers the chat. */
export function addIdeas(ideas: Idea[], { isNextStop = false } = {}) {
  const now = timeNow();
  for (const idea of ideas) {
    const entry = newEntry(thingFor(idea), whenFor(idea, parisDate(now)), now);
    myDay.save(entry);
    if (isNextStop) nextStop.choose(entry.id, entry.day);
  }
}

export function useIsInDay() {
  const { entries } = useMyDay();
  const today = useToday();
  return (idea: Idea): DayEntry | undefined =>
    entryMadeBy(entries, thingFor(idea), whenFor(idea, today), today);
}

/** Leaves only a dinner, so every try starts from the same afternoon. */
export function clearTheDay() {
  rememberAskedToStartTrip();
  nextStop.forget();
  for (const { id } of myDay.current().items) myDay.remove(id);
  const now = timeNow();
  const startsAt = parisTimeToInstant(parisDate(now), "18:30");
  const dinner: Addable = {
    kind: "meal",
    placeId: "8598d1c9-9693-4b10-a7a8-50077ba62a3f",
    name: "Captain Jack's",
  };
  myDay.save(newEntry(dinner, { startsAt }, now));
}
