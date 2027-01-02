import { formatDay, formatParisTime, parisDate, toMs } from "@planner/planning-engine";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { useTrip, useTrips } from "@/features/trips/state/trip-context.tsx";
import { type Booking, daysStillAhead } from "@/features/trips/utils/trip.ts";
import type { RestaurantState } from "@/services/themeparks/restaurants.ts";
import { DidNotLoadHere } from "@/shared/components/did-not-load-here.tsx";
import { AddToggle } from "@/shared/components/ui/add-toggle.tsx";
import { Button } from "@/shared/components/ui/button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { notify, notifyWithUndo } from "@/shared/components/ui/notices.tsx";
import { currentMinute, useToday } from "@/shared/hooks/clock.ts";
import {
  type Addable,
  type DayEntry,
  dayOf,
  entryMadeBy,
  myDay,
  newEntry,
  untimedPlan,
  type When,
} from "../state/my-day.ts";
import { nextStop } from "../utils/next-stop.ts";

export function describeAdded({ day, at, status }: DayEntry, now: string): string {
  const isToday = day === parisDate(now);
  const words = isToday ? "Added to your day" : `Added to ${formatDay(day)}`;
  if (at === null) return words;
  return `${words} ${status === "done" ? "at" : "for"} ${formatParisTime(at)}`;
}

type AddOptions = { offersLater?: boolean; isNextStop?: boolean | undefined };

type TripStore = ReturnType<typeof useTrips>["store"];

function saveInTrip(store: TripStore, entry: DayEntry) {
  const { undoStart } = store.openTripFor(entry.day);
  myDay.save(entry);
  return undoStart;
}

/** For a card that shows for itself what was added, and has its own way back. */
export function useAddFromStardust() {
  const { store } = useTrips();
  return (thing: Addable, when: When): (() => void) => {
    const entry = newEntry(thing, when, new Date(currentMinute()).toISOString(), "stardust");
    const undoStart = saveInTrip(store, entry);
    return () => {
      myDay.remove(entry.id);
      undoStart?.();
    };
  };
}

/** Saves something for a day, in the trip that day belongs to. Starts one of just that day if needed. */
export function useAddToDay() {
  const { store } = useTrips();
  return (
    thing: Addable,
    when: When,
    { offersLater = false, isNextStop = false }: AddOptions = {},
  ) => {
    const now = new Date(currentMinute()).toISOString();
    const made = newEntry(thing, when, now, isNextStop ? "suggestion" : "manual");
    const plan =
      made.status === "done" && made.at
        ? untimedPlan(myDay.current().items, thing, parisDate(now))
        : undefined;
    const entry: DayEntry = plan ? { ...plan, at: made.at, status: "done" } : made;
    const undoStart = saveInTrip(store, entry);
    if (isNextStop && entry.day === parisDate(now)) nextStop.choose(entry.id, entry.day);
    notifyWithUndo({
      title: entry.name,
      description: `${describeAdded(entry, now)}${undoStart ? ". Started a trip for today." : ""}`,
      onUndo: () => {
        if (plan) myDay.save(plan);
        else myDay.remove(entry.id);
        undoStart?.();
      },
      ...(offersLater &&
        when === "now" && {
          instead: { label: "Plan for later", onPress: () => planForLater(entry) },
        }),
    });
  };
}

function planForLater(entry: DayEntry) {
  myDay.save({ ...entry, at: null, status: "planned" });
  notify("success", entry.name, "Planned for later today");
}

export function markDone(entry: DayEntry) {
  const now = currentMinute();
  const at = entry.at !== null && toMs(entry.at) <= now ? entry.at : new Date(now).toISOString();
  myDay.save({ ...entry, status: "done", at });
  notifyWithUndo({
    title: entry.name,
    description: `Done at ${formatParisTime(at)}`,
    onUndo: () => myDay.save(entry),
  });
}

/** Done, and straight back in the queue for the same ride. */
export function goAgain(entry: DayEntry) {
  const now = new Date(currentMinute()).toISOString();
  const again: DayEntry = { ...entry, id: crypto.randomUUID(), at: null, status: "planned" };
  myDay.save({ ...entry, status: "done", at: now });
  myDay.save(again);
  nextStop.choose(again.id, again.day);
  notifyWithUndo({
    title: entry.name,
    description: `Done at ${formatParisTime(now)}, and going again`,
    onUndo: () => {
      myDay.remove(again.id);
      myDay.save(entry);
      nextStop.choose(entry.id, entry.day);
    },
  });
}

export function finishBooking({ id, title }: Booking) {
  nextStop.finishBooking(id, parisDate(new Date(currentMinute()).toISOString()));
  notifyWithUndo({
    title,
    description: "Done",
    onUndo: () => nextStop.resumeBooking(id),
  });
}

export function removeFromDay(entry: DayEntry) {
  myDay.remove(entry.id);
  notifyWithUndo({
    title: entry.name,
    description: "Taken off your day",
    onUndo: () => myDay.save(entry),
  });
}

/** Rides are nearly always added on the way out. Anything else could be for later. */
const asksTime = ({ kind }: Addable) => kind !== "ride";

export const useAsksDay = () => daysStillAhead(useTrip().trip, useToday()).length > 0;

/** What to ask before adding something from today's lists. */
export function useAsksFirst(): (thing: Addable) => boolean {
  const asksDay = useAsksDay();
  return (thing) => asksDay || asksTime(thing);
}

export function InYourDay({
  thing,
  when,
  corner = false,
}: {
  thing: Addable;
  when: When;
  corner?: boolean;
}) {
  const { trip, entries } = useTrip();
  const today = useToday();
  const addToDay = useAddToDay();
  const [isAsking, setAsking] = useState(false);
  const isForToday = dayOf(when, today) === today;
  const asksFirst = useAsksFirst()(thing) && isForToday;
  const tripDays = isForToday ? daysStillAhead(trip, today) : [];
  const entry = [when, ...tripDays.map((day) => ({ someTimeOn: day }))]
    .flatMap((choice) => entryMadeBy(entries, thing, choice, today) ?? [])
    .at(-1);
  const press = () => {
    if (!entry && asksFirst) {
      setAsking(true);
      return false;
    }
    if (entry) removeFromDay(entry);
    else addToDay(thing, when, { offersLater: true });
    return true;
  };
  return (
    <>
      <AddToggle name={thing.name} pressed={entry !== undefined} onPress={press} corner={corner} />
      {asksFirst && (
        <Panel title={thing.name} open={isAsking} onOpenChange={setAsking}>
          <BeforeAdding thing={thing} when={when} onAdded={() => setAsking(false)} />
        </Panel>
      )}
    </>
  );
}

/** "Let's go" is about right now, so it never asks which day or what time. */
export function AddSuggested({ thing, when, onAdded, children }: Asked & { children: ReactNode }) {
  const addToDay = useAddToDay();
  return (
    <Button
      variant="primary"
      onClick={() => {
        addToDay(thing, when, { isNextStop: true });
        onAdded();
      }}
    >
      {children}
    </Button>
  );
}

export type Asked = { thing: Addable; when: When; onAdded: () => void };

const TimeChoice = lazy(() =>
  import("./time-choice.tsx").then(
    ({ TimeChoice }) => ({ default: TimeChoice }),
    () => ({ default: DidNotLoadHere }),
  ),
);

export function BeforeAdding(asked: Asked) {
  const asksDay = useAsksDay();
  const [isForToday, setForToday] = useState(!asksDay);
  if (!isForToday) return <DayChoice {...asked} onToday={() => setForToday(true)} />;
  return (
    <Suspense fallback={<p className="min-h-[11rem] text-muted">One moment</p>}>
      <TimeChoice {...asked} takesFocus={asksDay} />
    </Suspense>
  );
}

function DayChoice({ thing, when, onAdded, onToday }: Asked & { onToday: () => void }) {
  const { trip } = useTrip();
  const tripDays = daysStillAhead(trip, useToday());
  const addToDay = useAddToDay();
  const add = (chosen: When) => {
    onAdded();
    addToDay(thing, chosen);
  };
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Which day?</h3>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
        {tripDays.map((day) => (
          <Button key={day} onClick={() => add({ someTimeOn: day })}>
            {formatDay(day)}
          </Button>
        ))}
      </div>
      <div className="border-line border-t pt-3">
        <p className="mb-2 font-medium">In the parks now?</p>
        <Button onClick={() => (asksTime(thing) ? onToday() : add(when))}>Today</Button>
      </div>
    </div>
  );
}

/** Food that opens later is a plan. Food that never opens that day can't be added. */
export function whenToEat(
  state: RestaurantState | undefined,
  day: string,
  now: string,
): When | null {
  if (state?.kind === "closed" || state?.kind === "refurbishment") return null;
  if (day !== parisDate(now)) return { someTimeOn: day };
  const opensAt = state && "opensAt" in state ? state.opensAt : null;
  return opensAt && toMs(opensAt) > toMs(now) ? { someTimeOn: day, opensAt } : "now";
}
