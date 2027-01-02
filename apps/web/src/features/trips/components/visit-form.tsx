import {
  daysBetween,
  formatParisTime,
  formatTripLength,
  parisDate,
  parisTimeToInstantOrNull,
} from "@planner/planning-engine";
import { LONGEST_TRIP_DAYS } from "@planner/trip";
import { type ReactNode, type SubmitEvent, useState } from "react";
import { flushSync } from "react-dom";
import { DateField, DateRangeField } from "@/shared/components/ui/date-field.tsx";
import { TimeField } from "@/shared/components/ui/time-field.tsx";
import { ToggleChoice } from "@/shared/components/ui/toggle.tsx";
import { focusFirstError } from "@/shared/utils/focus.ts";
import { useTrip } from "../state/trip-context.tsx";
import { isDayTrip, noTimes, type Plan, type Stay, type TripDates } from "../utils/trip.ts";
import { NOT_STAYING } from "./stay-fields.tsx";

const saveMessages = { unchanged: "", saved: "Saved", unsaved: "Not saved yet." };

type Length = "day" | "days";
const lengths: { id: Length; name: string }[] = [
  { id: "day", name: "Day trip" },
  { id: "days", name: "Multi-day trip" },
];

type HotelStay = Omit<Stay, "ticket">;
const noStay: HotelStay = { hotelId: NOT_STAYING, extraMagicTime: false, breakfast: "none" };
const stayNotAsked: HotelStay = { hotelId: null, extraMagicTime: null, breakfast: null };

type Draft = {
  length: Length;
  dates: TripDates | null;
  arrivalTime: string;
  departureTime: string;
};

const toDraft = ({ dates, arrivesAt, leavesAt }: Plan): Draft => ({
  length: isDayTrip({ dates }) ? "day" : "days",
  dates,
  arrivalTime: arrivesAt ? formatParisTime(arrivesAt) : "",
  departureTime: leavesAt ? formatParisTime(leavesAt) : "",
});

const hotelStayOf = ({ ticket: _, ...stay }: Stay): HotelStay => stay;

const earlierOf = (a: string, b: string) => (daysBetween(a, b) > 0 ? a : b);

const findError = ({ length, dates }: Draft, today: string) => {
  if (!dates)
    return length === "day"
      ? "Choose the day of your trip."
      : "Choose the days you arrive and leave.";
  return dates.last < today ? "This trip has already finished. Choose new dates." : undefined;
};

export function VisitForm({
  id,
  isSetup = false,
  onSubmitted,
  children,
}: {
  id?: string;
  isSetup?: boolean;
  onSubmitted: () => void;
  children?: ReactNode;
}) {
  const { trip, dispatch } = useTrip();
  const [draft, setDraft] = useState(() => toDraft(trip.plan));
  const [stayedOver, setStayedOver] = useState(() => ({
    dates: isDayTrip(trip.plan) ? null : trip.plan.dates,
    stay: isDayTrip(trip.plan) ? stayNotAsked : hotelStayOf(trip.plan.stay),
  }));
  const [error, setError] = useState<string>();
  const today = parisDate(new Date().toISOString());
  const savedFirst = trip.plan.dates?.first ?? today;
  const [saveState, setSaveState] = useState<"unchanged" | "saved" | "unsaved">("unchanged");
  const change = (part: Partial<Draft>) => {
    const next = { ...draft, ...part };
    const { dates } = next;
    const found = findError(next, today);
    setDraft(next);
    setError(dates ? found : undefined);
    setSaveState(found ? "unsaved" : "saved");
    const wasDayTrip = isDayTrip(trip.plan);
    const isNowDayTrip = next.length === "day" && !wasDayTrip;
    const staysOverAgain =
      next.length === "days" && wasDayTrip && trip.plan.stay.hotelId === NOT_STAYING;
    if (!dates || found) {
      if (isSetup && trip.plan.dates) {
        dispatch({ type: "clear-visit" });
        if (staysOverAgain) dispatch({ type: "set-stay", change: stayedOver.stay });
      }
      return;
    }
    if (isNowDayTrip) {
      setStayedOver({ dates: trip.plan.dates, stay: hotelStayOf(trip.plan.stay) });
      dispatch({ type: "set-stay", change: noStay });
    }
    if (staysOverAgain) dispatch({ type: "set-stay", change: stayedOver.stay });
    dispatch({
      type: "set-visit",
      dates,
      ...(next.length === "day"
        ? noTimes
        : {
            arrivesAt: parisTimeToInstantOrNull(dates.first, next.arrivalTime),
            leavesAt: parisTimeToInstantOrNull(dates.last, next.departureTime),
          }),
    });
  };

  const changeLength = (length: Length) => {
    const { dates } = draft;
    change({
      length,
      dates:
        length === "day" ? dates && { first: dates.first, last: dates.first } : stayedOver.dates,
    });
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) {
      if (isSetup) dispatch({ type: "clear-visit" });
      return;
    }
    const found = findError(draft, today);
    if (found) {
      flushSync(() => setError(found));
      focusFirstError(form);
      return;
    }
    onSubmitted();
  };

  return (
    <form
      id={id}
      noValidate
      onSubmit={submit}
      onChange={() => {
        if (!draft.dates) setError(undefined);
      }}
      className="space-y-2"
    >
      <ToggleChoice
        label="Length of trip"
        value={draft.length}
        options={lengths}
        onChange={changeLength}
      />
      {draft.length === "day" ? (
        <DateField
          label="Date"
          problem="Choose a day from the calendar."
          value={draft.dates?.first ?? null}
          min={earlierOf(savedFirst, today)}
          error={error}
          onChange={(day) => change({ dates: day ? { first: day, last: day } : null })}
        />
      ) : (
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
      )}
      {draft.length === "days" && (
        <>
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
        </>
      )}
      {!isSetup && (
        <p role="status" className={`min-h-6 ${saveState === "saved" ? "text-good" : "text-warn"}`}>
          {saveMessages[saveState]}
        </p>
      )}
      {children}
    </form>
  );
}
