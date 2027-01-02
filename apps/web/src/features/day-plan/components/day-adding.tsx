import { formatDay, formatParisTime, parisDate, toMs } from "@planner/planning-engine";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { useTrip, useTrips } from "@/features/trips/state/trip-context.tsx";
import { type ListedTrip, tripCovering } from "@/features/trips/state/trip-store.ts";
import { type Booking, daysStillAhead } from "@/features/trips/utils/trip.ts";
import type { RestaurantState } from "@/services/themeparks/restaurants.ts";
import { DidNotLoadHere } from "@/shared/components/did-not-load-here.tsx";
import { AddToggle } from "@/shared/components/ui/add-toggle.tsx";
import { Button } from "@/shared/components/ui/button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { notifyWithUndo } from "@/shared/components/ui/notices.tsx";
import { currentMinute, useToday } from "@/shared/hooks/clock.ts";
import { tripForWishes, useWishList } from "../hooks/use-wish-list.ts";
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
import { type Wish, wishes } from "../state/wishes.ts";
import { nextStop } from "../utils/next-stop.ts";

export function describeAdded({ day, at, status }: DayEntry, now: string): string {
  const isToday = day === parisDate(now);
  const words = isToday ? "Added to your day" : `Added to ${formatDay(day)}`;
  if (at === null) return words;
  return `${words} ${status === "done" ? "at" : "for"} ${formatParisTime(at)}`;
}

type AddOptions = { isNextStop?: boolean | undefined };

type TripStore = ReturnType<typeof useTrips>["store"];

function saveInTrip(store: TripStore, entry: DayEntry) {
  const { tripId, undoStart } = store.openTripFor(entry.day);
  myDay.save(entry);
  const undoFulfil = fulfilWish(tripId, entry);
  return {
    isNewTrip: undoStart !== null,
    undoSave: () => {
      undoFulfil();
      undoStart?.();
    },
  };
}

/** A ride with a day but no time is a hope, not a plan. */
function rideHopeDay({ kind, placeId }: Addable, when: When, today: string) {
  if (kind !== "ride" || !placeId || when === "now" || !("someTimeOn" in when)) return null;
  return when.someTimeOn >= today ? { rideId: placeId, day: when.someTimeOn } : null;
}

/** Saves a wish on the trip that has this day, and returns how to take it back. */
function saveWish(store: TripStore, rideId: string, name: string, day: string) {
  const { tripId, undoStart } = store.openTripFor(day);
  return replaceWish({ tripId, rideId, name, day }, undoStart);
}

function replaceWish(wish: Wish, undoStart: (() => void) | null = null) {
  const before = wishes.find(wish.tripId, wish.rideId);
  wishes.save(wish);
  return () => {
    if (before) wishes.save(before);
    else wishes.remove(wish);
    undoStart?.();
  };
}

/** Once a ride is done it is no longer something to hope for. */
function fulfilWish(tripId: string | undefined, { kind, placeId, status }: DayEntry) {
  const wish =
    kind === "ride" && status === "done" && tripId ? wishes.find(tripId, placeId) : undefined;
  if (wish) wishes.remove(wish);
  return () => {
    if (wish) wishes.save(wish);
  };
}

export function useWishing() {
  const { store } = useTrips();
  return {
    /** A null day means any day of the trip. Without a trip, a wish starts one of just today. */
    wishFor(rideId: string, name: string, day: string | null, trip: ListedTrip | undefined) {
      const today = parisDate(new Date(currentMinute()).toISOString());
      const undo = trip
        ? replaceWish({ tripId: trip.id, rideId, name, day })
        : saveWish(store, rideId, name, today);
      notifyWithUndo({ title: name, description: describeWish(day, today), onUndo: undo });
    },
    dropWish(wish: Wish) {
      wishes.remove(wish);
      notifyWithUndo({
        title: wish.name,
        description: "Taken off your wish list",
        onUndo: () => wishes.save(wish),
      });
    },
  };
}

const describeWish = (day: string | null, today: string) =>
  day === null
    ? "On your wish list for any day"
    : `On your wish list for ${day === today ? "today" : formatDay(day)}`;

/** For a card that shows for itself what was added, and has its own way back. */
export function useAddFromStardust() {
  const { store } = useTrips();
  return (thing: Addable, when: When): (() => void) => {
    const now = new Date(currentMinute()).toISOString();
    const hopedDay = rideHopeDay(thing, when, parisDate(now));
    if (hopedDay) return saveWish(store, hopedDay.rideId, thing.name, hopedDay.day);
    const entry = newEntry(thing, when, now, "stardust");
    const { undoSave } = saveInTrip(store, entry);
    return () => {
      myDay.remove(entry.id);
      undoSave();
    };
  };
}

/** Saves something for a day, in the trip that day belongs to. Starts one of just that day if needed. */
export function useAddToDay() {
  const { store } = useTrips();
  return (thing: Addable, when: When, { isNextStop = false }: AddOptions = {}) => {
    const now = new Date(currentMinute()).toISOString();
    const hoped = isNextStop ? null : rideHopeDay(thing, when, parisDate(now));
    if (hoped) {
      const onUndo = saveWish(store, hoped.rideId, thing.name, hoped.day);
      const description = describeWish(hoped.day, parisDate(now));
      notifyWithUndo({ title: thing.name, description, onUndo });
      return;
    }
    const made = newEntry(thing, when, now, isNextStop ? "suggestion" : "manual");
    const plan =
      made.status === "done" && made.at
        ? untimedPlan(myDay.current().items, thing, parisDate(now))
        : undefined;
    const entry: DayEntry = plan ? { ...plan, at: made.at, status: "done" } : made;
    const { isNewTrip, undoSave } = saveInTrip(store, entry);
    if (isNextStop && entry.day === parisDate(now)) nextStop.choose(entry.id, entry.day);
    notifyWithUndo({
      title: entry.name,
      description: `${describeAdded(entry, now)}${isNewTrip ? ". Started a trip for today." : ""}`,
      onUndo: () => {
        if (plan) myDay.save(plan);
        else myDay.remove(entry.id);
        undoSave();
      },
    });
  };
}

export function useTickingOff() {
  const { state, store } = useTrips();
  const finish = (entry: DayEntry, at: string) => {
    const done: DayEntry = { ...entry, status: "done", at };
    myDay.save(done);
    return fulfilWish(tripCovering(state, entry.day)?.id, done);
  };
  return {
    markDone(entry: DayEntry) {
      const now = currentMinute();
      const at =
        entry.at !== null && toMs(entry.at) <= now ? entry.at : new Date(now).toISOString();
      const undoFulfil = finish(entry, at);
      notifyWithUndo({
        title: entry.name,
        description: `Done at ${formatParisTime(at)}`,
        onUndo: () => {
          myDay.save(entry);
          undoFulfil();
        },
      });
    },

    /** Done, and straight back in the queue for the same ride. */
    goAgain(entry: DayEntry) {
      const now = new Date(currentMinute()).toISOString();
      const again: DayEntry = { ...entry, id: crypto.randomUUID(), at: null, status: "planned" };
      const undoFulfil = finish(entry, now);
      myDay.save(again);
      nextStop.choose(again.id, again.day);
      notifyWithUndo({
        title: entry.name,
        description: `Done at ${formatParisTime(now)}, and going again`,
        onUndo: () => {
          myDay.remove(again.id);
          myDay.save(entry);
          undoFulfil();
          nextStop.choose(entry.id, entry.day);
        },
      });
    },

    /** A ride they said yes to and then passed over goes back to being a hope. */
    letGo(entryId: string) {
      nextStop.letGo(entryId);
      const entry = myDay.current().items.find(({ id }) => id === entryId);
      if (!entry?.placeId || entry.kind !== "ride" || entry.at !== null) return;
      myDay.remove(entryId);
      const trip = tripCovering(state, entry.day);
      if (!trip || !wishes.find(trip.id, entry.placeId))
        saveWish(store, entry.placeId, entry.name, entry.day);
    },
  };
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

/** A ride just done goes in as done now. Anything else could be for later. */
const asksTime = ({ kind }: Addable) => kind !== "ride";

export const useAsksDay = () => daysStillAhead(useTrip().trip, useToday()).length > 0;

/** What to ask before adding something from today's lists. */
export function useAsksFirst(): (thing: Addable) => boolean {
  const asksDay = useAsksDay();
  return (thing) => asksDay || asksTime(thing);
}

type InYourDayProps = { thing: Addable; when: When; corner?: boolean };

export function InYourDay(props: InYourDayProps) {
  return props.thing.kind === "ride" ? <RideInYourDay {...props} /> : <ThingInYourDay {...props} />;
}

/** A ride could be one they just did or one they hope for, so a press asks which. */
function RideInYourDay({ thing, when, corner = false }: InYourDayProps) {
  const { entries } = useTrip();
  const today = useToday();
  const { state } = useTrips();
  const hopes = useWishList(tripForWishes(state, today));
  const [isAsking, setAsking] = useState(false);
  const entry = entryMadeBy(entries, thing, "now", today);
  const isWished = hopes.some(({ wish }) => wish.rideId === thing.placeId);
  const press = () => {
    if (entry) removeFromDay(entry);
    else setAsking(true);
    return entry !== undefined;
  };
  return (
    <>
      <AddToggle
        label={isWished ? `Change ${thing.name} on your wish list` : `Add ${thing.name}`}
        pressed={entry !== undefined}
        isWished={isWished}
        onPress={press}
        corner={corner}
      />
      <RidePanel thing={thing} when={when} open={isAsking} onOpenChange={setAsking} />
    </>
  );
}

export function RidePanel({
  thing,
  when = "now",
  open,
  onOpenChange,
}: {
  thing: Addable;
  when?: When;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Panel title={thing.name} open={open} onOpenChange={onOpenChange}>
      <Suspense fallback={<p className="min-h-[11rem] text-muted">One moment</p>}>
        <RideChoice thing={thing} when={when} onAdded={() => onOpenChange(false)} />
      </Suspense>
    </Panel>
  );
}

function ThingInYourDay({ thing, when, corner = false }: InYourDayProps) {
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
    else addToDay(thing, when);
    return true;
  };
  return (
    <>
      <AddToggle
        label={`Add ${thing.name} to your day`}
        pressed={entry !== undefined}
        onPress={press}
        corner={corner}
      />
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

const RideChoice = lazy(() =>
  import("./ride-choice.tsx").then(
    ({ RideChoice }) => ({ default: RideChoice }),
    () => ({ default: DidNotLoadHere }),
  ),
);

export function BeforeAdding(asked: Asked) {
  const asksDay = useAsksDay();
  const [isForToday, setForToday] = useState(!asksDay);
  if (asked.thing.kind === "ride")
    return (
      <Suspense fallback={<p className="min-h-[11rem] text-muted">One moment</p>}>
        <RideChoice {...asked} />
      </Suspense>
    );
  if (!isForToday) return <DayChoice {...asked} onToday={() => setForToday(true)} />;
  return (
    <Suspense fallback={<p className="min-h-[11rem] text-muted">One moment</p>}>
      <TimeChoice {...asked} takesFocus={asksDay} />
    </Suspense>
  );
}

function DayChoice({ thing, onAdded, onToday }: Asked & { onToday: () => void }) {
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
        <Button onClick={onToday}>Today</Button>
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
