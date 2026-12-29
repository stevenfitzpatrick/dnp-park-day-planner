import {
  daysBetween,
  formatParisTime,
  parisDate,
  parisTimeToInstantOrNull,
} from "@planner/planning-engine";
import { type ReactNode, type SubmitEvent, useState } from "react";
import { flushSync } from "react-dom";
import type { Plan, TripDates } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { DateField, TimeField } from "../../ui/controls.tsx";
import { focusFirstError } from "../../ui/focus.ts";

const saveMessages = { unchanged: "", saved: "Saved", unsaved: "Not saved yet." };
const LONGEST_TRIP_DAYS = 30;

type Draft = TripDates & { arrivalTime: string; departureTime: string };
type VisitErrors = { [field in "first" | "last"]?: string | undefined };

const toDraft = ({ dates, arrivesAt, leavesAt }: Plan): Draft => ({
  first: dates?.first ?? "",
  last: dates?.last ?? "",
  arrivalTime: arrivesAt ? formatParisTime(arrivesAt) : "",
  departureTime: leavesAt ? formatParisTime(leavesAt) : "",
});

const earlierOf = (a: string, b: string) => (daysBetween(a, b) > 0 ? a : b);

function findErrors({ first, last }: TripDates, today: string): VisitErrors {
  if (!first || !last)
    return {
      first: first ? undefined : "Choose the day you arrive, today or later.",
      last: last ? undefined : "Choose the day you leave, on or after your arrival day.",
    };
  if (last < first) return { last: "Choose your arrival day or a later one." };
  if (last < today) return { last: "This day has already passed." };
  if (daysBetween(first, last) >= LONGEST_TRIP_DAYS)
    return { last: `Trips can be up to ${LONGEST_TRIP_DAYS} days long.` };
  return {};
}

export function VisitForm({
  onSubmitted,
  children,
}: {
  onSubmitted?: () => void;
  children?: ReactNode;
}) {
  const { trip, dispatch } = useTrip();
  const [draft, setDraft] = useState(() => toDraft(trip.plan));
  const [errors, setErrors] = useState<VisitErrors>({});
  const today = parisDate(new Date().toISOString());
  const savedFirst = trip.plan.dates?.first ?? today;
  const [saveState, setSaveState] = useState<"unchanged" | "saved" | "unsaved">("unchanged");
  const change = (part: Partial<Draft>) => {
    const next = { ...draft, ...part };
    const found = next.first && next.last ? findErrors(next, today) : {};
    const isValid = Boolean(next.first && next.last && !found.first && !found.last);
    setDraft(next);
    setErrors(found);
    setSaveState(isValid ? "saved" : "unsaved");
    if (!isValid) {
      if (onSubmitted && trip.plan.dates) dispatch({ type: "clear-visit" });
      return;
    }
    dispatch({
      type: "set-visit",
      dates: { first: next.first, last: next.last },
      arrivesAt: parisTimeToInstantOrNull(next.first, next.arrivalTime),
      leavesAt: parisTimeToInstantOrNull(next.last, next.departureTime),
    });
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const found = findErrors(draft, today);
    if (found.first || found.last) {
      flushSync(() => setErrors(found));
      focusFirstError(form);
      return;
    }
    if (!form.reportValidity()) {
      dispatch({ type: "clear-visit" });
      return;
    }
    onSubmitted?.();
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-2">
      <DateField
        label="Arrive"
        value={draft.first}
        min={earlierOf(savedFirst, today)}
        error={errors.first}
        onChange={(first) => change({ first })}
      />
      <TimeField
        label="Arrival time (optional)"
        value={draft.arrivalTime}
        onChange={(arrivalTime) => change({ arrivalTime })}
      />
      <DateField
        label="Leave"
        value={draft.last}
        min={draft.first || today}
        error={errors.last}
        onChange={(last) => change({ last })}
      />
      <TimeField
        label="Leaving time (optional)"
        value={draft.departureTime}
        onChange={(departureTime) => change({ departureTime })}
      />
      {onSubmitted ? (
        children
      ) : (
        <p role="status" className={`min-h-6 ${saveState === "saved" ? "text-good" : "text-warn"}`}>
          {saveMessages[saveState]}
        </p>
      )}
    </form>
  );
}
