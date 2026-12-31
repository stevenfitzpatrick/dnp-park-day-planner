import { formatDay, formatParisTime, parisDate, toMs } from "@planner/planning-engine";
import { type ReactNode, useState } from "react";
import { useRememberedAccount } from "../state/account.ts";
import { currentMinute, useToday } from "../state/clock.ts";
import {
  type Addable,
  type DayEntry,
  dayOf,
  entryMadeBy,
  myDay,
  newEntry,
  untimedPlan,
  useMyDay,
  type When,
} from "../state/my-day.ts";
import { nextStop } from "../state/next-stop.ts";
import type { RestaurantState } from "../state/restaurants.ts";
import { rememberAskedToStartTrip, wasAskedToStartTrip } from "../state/storage.ts";
import { type Booking, daysStillAhead } from "../state/trip.ts";
import { useTrip, useTrips } from "../state/trip-context.tsx";
import { isBlank, libraryIn, openSaved } from "../state/trip-store.ts";
import { AddToggle, Button, notify, notifyWithUndo, Panel } from "../ui/controls.tsx";

export function describeAdded({ day, at, status }: DayEntry, now: string): string {
  const isToday = day === parisDate(now);
  const words = isToday ? "Added to your day" : `Added to ${formatDay(day)}`;
  if (at === null) return words;
  return `${words} ${status === "done" ? "at" : "for"} ${formatParisTime(at)}`;
}

export function addToDay(
  thing: Addable,
  when: When,
  {
    offersLater = false,
    isNextStop = false,
  }: { offersLater?: boolean; isNextStop?: boolean | undefined } = {},
) {
  const now = new Date(currentMinute()).toISOString();
  const { items } = myDay.current();
  const plan = when === "now" ? untimedPlan(items, thing, parisDate(now)) : undefined;
  const entry: DayEntry = plan ? { ...plan, at: now, status: "done" } : newEntry(thing, when, now);
  myDay.save(entry);
  if (isNextStop && entry.day === parisDate(now)) nextStop.choose(entry.id, entry.day);
  notifyWithUndo({
    title: entry.name,
    description: describeAdded(entry, now),
    onUndo: () => (plan ? myDay.save(plan) : myDay.remove(entry.id)),
    ...(offersLater &&
      when === "now" && {
        instead: { label: "Plan for later", onPress: () => planForLater(entry) },
      }),
  });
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

export type Question = "which-day" | "start-trip";

export const questionTitles: Record<Question, string> = {
  "which-day": "Which day?",
  "start-trip": "Start a trip for today?",
};

export function useQuestion(): Question | null {
  const { trip } = useTrip();
  const { state } = useTrips();
  const today = useToday();
  if (daysStillAhead(trip, today).length > 0) return "which-day";
  const hasNoTrip = isBlank(trip) && !libraryIn(state)?.trips.length;
  return hasNoTrip && !wasAskedToStartTrip() ? "start-trip" : null;
}

export function InYourDay({ thing, when }: { thing: Addable; when: When }) {
  const { entries } = useMyDay();
  const { trip } = useTrip();
  const today = useToday();
  const [isAsking, setAsking] = useState(false);
  const isForToday = dayOf(when, today) === today;
  const question = useQuestion();
  const tripDays = isForToday ? daysStillAhead(trip, today) : [];
  const entry = [when, ...tripDays.map((day) => ({ someTimeOn: day }))]
    .flatMap((choice) => entryMadeBy(entries, thing, choice, today) ?? [])
    .at(-1);
  const press = () => {
    if (!entry && isForToday && question) {
      setAsking(true);
      return false;
    }
    if (entry) removeFromDay(entry);
    else addToDay(thing, when, { offersLater: true });
    return true;
  };
  return (
    <>
      <AddToggle name={thing.name} pressed={entry !== undefined} onPress={press} />
      {isForToday && question && (
        <AskFirst
          question={question}
          thing={thing}
          when={when}
          isAsking={isAsking}
          setAsking={setAsking}
        />
      )}
    </>
  );
}

function AskFirst({
  question,
  isAsking,
  setAsking,
  onAdded,
  ...asked
}: Omit<Asked, "onAdded"> & {
  question: Question;
  isAsking: boolean;
  setAsking: (isAsking: boolean) => void;
  onAdded?: () => void;
}) {
  return (
    <Panel title={questionTitles[question]} open={isAsking} onOpenChange={setAsking}>
      <BeforeAdding
        question={question}
        {...asked}
        onAdded={() => {
          setAsking(false);
          onAdded?.();
        }}
      />
    </Panel>
  );
}

/** "Let's go" is about right now, so it never asks which day. */
export function AddSuggested({ thing, when, onAdded, children }: Asked & { children: ReactNode }) {
  const [isAsking, setAsking] = useState(false);
  const offersTrip = useQuestion() === "start-trip";
  const press = () => {
    if (offersTrip) {
      setAsking(true);
      return;
    }
    addToDay(thing, when, { isNextStop: true });
    onAdded();
  };
  return (
    <>
      <Button variant="primary" onClick={press}>
        {children}
      </Button>
      {offersTrip && (
        <AskFirst
          question="start-trip"
          thing={thing}
          when={when}
          isAsking={isAsking}
          setAsking={setAsking}
          onAdded={onAdded}
          isNextStop
        />
      )}
    </>
  );
}

export type Asked = {
  thing: Addable;
  when: When;
  onAdded: () => void;
  isNextStop?: boolean | undefined;
};

export const BeforeAdding = ({ question, ...asked }: Asked & { question: Question }) =>
  question === "which-day" ? <DayChoice {...asked} /> : <TripOffer {...asked} />;

/** Starts a trip of one day and opens it. Null when another one is already being added. */
function useStartTripForToday(): (() => void) | null {
  const { state, store } = useTrips();
  const { account } = useRememberedAccount();
  const today = useToday();
  const hasSavedTripOpen = openSaved(state) !== undefined;
  if (!isBlank(state.local) || (hasSavedTripOpen && !account?.canCreateTrips)) return null;
  return () => {
    if (hasSavedTripOpen) store.open(null);
    const dates = { first: today, last: today };
    store.dispatch({ type: "set-visit", dates, arrivesAt: null, leavesAt: null }, today);
    store.dispatch({ type: "finish-setup" }, today);
  };
}

function DayChoice({ thing, when, onAdded }: Asked) {
  const { trip } = useTrip();
  const tripDays = daysStillAhead(trip, useToday());
  const startTrip = useStartTripForToday();
  const add = (chosen: When) => () => {
    onAdded();
    addToDay(thing, chosen);
  };
  return (
    <div className="space-y-3">
      <p>
        Add <strong className="font-semibold">{thing.name}</strong> to your trip.
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
        {tripDays.map((day) => (
          <Button key={day} onClick={add({ someTimeOn: day })}>
            {formatDay(day)}
          </Button>
        ))}
      </div>
      <div className="border-line border-t pt-3">
        <p className="mb-2 font-medium">In the parks now?</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={add(when)}>Just today</Button>
          {startTrip && (
            <Button
              onClick={() => {
                startTrip();
                add(when)();
              }}
            >
              Start trip
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function TripOffer({ thing, when, onAdded, isNextStop }: Asked) {
  const { account } = useRememberedAccount();
  const startTrip = useStartTripForToday();
  const add = () => {
    rememberAskedToStartTrip();
    onAdded();
    addToDay(thing, when, { offersLater: true, isNextStop });
  };
  return (
    <div className="space-y-3">
      <p>
        <strong className="font-semibold">{thing.name}</strong> is going into Your day. Want a trip
        too, so today shows on your Trip page?
      </p>
      <p className="text-muted text-sm">
        {account?.canCreateTrips
          ? "Saved to your account."
          : "Saved on this device. No sign-in needed."}
      </p>
      <div className="grid gap-2">
        <Button
          variant="primary"
          onClick={() => {
            startTrip?.();
            add();
          }}
        >
          Start trip
        </Button>
        <Button onClick={add}>No thanks</Button>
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
  const opensLater = state !== undefined && "opensAt" in state && toMs(state.opensAt) > toMs(now);
  return day !== parisDate(now) || opensLater ? { someTimeOn: day } : "now";
}
