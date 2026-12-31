import {
  daysBetween,
  formatParisTime,
  formatTripLength,
  parisDate,
  parisTimeToInstantOrNull,
} from "@planner/planning-engine";
import { type ReactNode, type SubmitEvent, useState } from "react";
import { flushSync } from "react-dom";
import type { Plan, TripDates } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { DateRangeField, TimeField } from "../../ui/date-and-number-fields.tsx";
import { focusFirstError } from "../../ui/focus.ts";

const saveMessages = { unchanged: "", saved: "Saved", unsaved: "Not saved yet." };
const LONGEST_TRIP_DAYS = 30;

type Draft = { dates: TripDates | null; arrivalTime: string; departureTime: string };

const toDraft = ({ dates, arrivesAt, leavesAt }: Plan): Draft => ({
  dates,
  arrivalTime: arrivesAt ? formatParisTime(arrivesAt) : "",
  departureTime: leavesAt ? formatParisTime(leavesAt) : "",
});

const earlierOf = (a: string, b: string) => (daysBetween(a, b) > 0 ? a : b);

const findError = (dates: TripDates | null, today: string) => {
  if (!dates) return "Choose the days you arrive and leave.";
  return dates.last < today ? "This trip has already finished. Choose new dates." : undefined;
};

export function VisitForm({
  isSetup = false,
  onSubmitted,
  children,
}: {
  isSetup?: boolean;
  onSubmitted: () => void;
  children: ReactNode;
}) {
  const { trip, dispatch } = useTrip();
  const [draft, setDraft] = useState(() => toDraft(trip.plan));
  const [error, setError] = useState<string>();
  const today = parisDate(new Date().toISOString());
  const savedFirst = trip.plan.dates?.first ?? today;
  const [saveState, setSaveState] = useState<"unchanged" | "saved" | "unsaved">("unchanged");
  const change = (part: Partial<Draft>) => {
    const next = { ...draft, ...part };
    const { dates } = next;
    const found = findError(dates, today);
    setDraft(next);
    setError(dates ? found : undefined);
    setSaveState(found ? "unsaved" : "saved");
    if (!dates || found) {
      if (isSetup && trip.plan.dates) dispatch({ type: "clear-visit" });
      return;
    }
    dispatch({
      type: "set-visit",
      dates,
      arrivesAt: parisTimeToInstantOrNull(dates.first, next.arrivalTime),
      leavesAt: parisTimeToInstantOrNull(dates.last, next.departureTime),
    });
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) {
      if (isSetup) dispatch({ type: "clear-visit" });
      return;
    }
    const found = findError(draft.dates, today);
    if (found) {
      flushSync(() => setError(found));
      focusFirstError(form);
      return;
    }
    onSubmitted();
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      onChange={() => {
        if (!draft.dates) setError(undefined);
      }}
      className="space-y-2"
    >
      <DateRangeField
        label="Trip dates"
        startLabel="Arrive"
        endLabel="Leave"
        hint="Choose the day you arrive, then the day you leave."
        endHint="Now choose the day you leave."
        summarise={({ first, last }) => formatTripLength(first, last)}
        problem={`Choose the day you arrive, then the day you leave, up to ${LONGEST_TRIP_DAYS} days in all.`}
        value={draft.dates}
        min={earlierOf(savedFirst, today)}
        maxDays={LONGEST_TRIP_DAYS}
        error={error}
        onChange={(dates) => change({ dates })}
      />
      <TimeField
        optional
        label="Arrival time (optional)"
        value={draft.arrivalTime}
        onChange={(arrivalTime) => change({ arrivalTime })}
      />
      <TimeField
        optional
        label="Leaving time (optional)"
        value={draft.departureTime}
        onChange={(departureTime) => change({ departureTime })}
      />
      {!isSetup && (
        <p role="status" className={`min-h-6 ${saveState === "saved" ? "text-good" : "text-warn"}`}>
          {saveMessages[saveState]}
        </p>
      )}
      {children}
    </form>
  );
}
