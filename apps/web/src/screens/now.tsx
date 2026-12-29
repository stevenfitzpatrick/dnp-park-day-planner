import {
  type Evaluation,
  explain,
  formatParisTime,
  type Recommendation,
  recommend,
} from "@planner/planning-engine";
import { Check, Coffee, RefreshCw, SkipForward, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Trip } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Button, SelectField, SwitchField } from "../ui/controls.tsx";
import { PageTitle, Section, Stack } from "../ui/layout.tsx";

export function NowScreen() {
  const { trip, snapshot, recommendation, dispatch } = useTrip();
  // "Show another" and "Take a break" are passing thoughts about this exact situation, so they
  // are forgotten as soon as anything changes.
  const [view, setView] = useState<{ trip: Trip; choice: number; wantsBreak: boolean }>();
  const { choice, wantsBreak } = view?.trip === trip ? view : { choice: 0, wantsBreak: false };
  const show = (change: { choice?: number; wantsBreak?: boolean }) =>
    setView({ trip, choice, wantsBreak, ...change });

  const result = wantsBreak
    ? recommend(snapshot, trip.preferences, { wantsBreak })
    : recommendation;
  const { decision } = result;
  const { headline, body } = explain(result, snapshot, choice);
  const chosen = decision.kind === "activity" ? decision.ranked[choice] : undefined;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  useEffect(() => {
    if (focusRequest > 0) headingRef.current?.focus();
  }, [focusRequest]);
  /** After an action the buttons change, so move focus to the new answer and have it read out. */
  const act = (action: () => void) => () => {
    action();
    setFocusRequest((n) => n + 1);
  };

  return (
    <>
      <PageTitle title="What next?" />
      <div className="grid items-start gap-4 desk:gap-6 desk:lg:grid-cols-[2fr_1fr]">
        <section
          aria-labelledby="answer"
          className="space-y-4 rounded-2xl border-2 border-accent bg-surface p-[16px] desk:space-y-6 desk:p-[32px]"
        >
          <h2
            id="answer"
            ref={headingRef}
            tabIndex={-1}
            className="font-bold text-2xl desk:text-3xl"
          >
            {headline}
          </h2>
          {chosen?.timing && <TimingFacts evaluation={chosen} />}
          <p>{body}</p>
          <Freshness result={result} />

          <div className="grid grid-cols-[repeat(auto-fit,minmax(max(7.5rem,40%),1fr))] gap-2 desk:flex desk:flex-wrap">
            {chosen?.timing && (
              <>
                <Button
                  variant="primary"
                  onClick={act(() =>
                    dispatch({
                      type: "complete-activity",
                      id: chosen.activity.id,
                      label: chosen.activity.name,
                      areaId: chosen.activity.areaId,
                      finishAt: chosen.timing?.finishAt ?? snapshot.now,
                    }),
                  )}
                >
                  <Check aria-hidden="true" size={20} /> Done
                </Button>
                <Button
                  onClick={act(() =>
                    dispatch({
                      type: "skip-activity",
                      id: chosen.activity.id,
                      label: chosen.activity.name,
                    }),
                  )}
                >
                  <SkipForward aria-hidden="true" size={20} /> Skip today
                </Button>
              </>
            )}
            {decision.kind === "activity" && decision.ranked.length > 1 && (
              <Button onClick={act(() => show({ choice: (choice + 1) % decision.ranked.length }))}>
                <RefreshCw aria-hidden="true" size={20} /> Show another
              </Button>
            )}
            {decision.kind === "head-to-booking" && (
              <Button
                variant="primary"
                onClick={act(() =>
                  dispatch({
                    type: "complete-booking",
                    booking: decision.route.commitment,
                    arriveAt: decision.route.arriveAt ?? snapshot.now,
                  }),
                )}
              >
                <Check aria-hidden="true" size={20} /> Booking done
              </Button>
            )}
            {decision.kind === "take-a-break" ? (
              <Button
                variant="primary"
                onClick={act(() => dispatch({ type: "finish-break", until: decision.until }))}
              >
                <Check aria-hidden="true" size={20} /> Break over
              </Button>
            ) : (
              !wantsBreak && (
                <Button onClick={act(() => show({ wantsBreak: true }))}>
                  <Coffee aria-hidden="true" size={20} /> Take a break
                </Button>
              )
            )}
            {wantsBreak && (
              <Button onClick={act(() => show({ wantsBreak: false }))}>Back to ideas</Button>
            )}
          </div>
          {decision.kind === "need-height" && (
            <Link to="/trip" className="inline-block py-2 font-semibold text-accent underline">
              Add heights on the Trip screen
            </Link>
          )}
        </section>

        <Stack>
          <Section title="Where you are">
            <SelectField
              label="Current area"
              value={trip.currentAreaId}
              options={snapshot.areas}
              onChange={(areaId) => dispatch({ type: "set-area", areaId })}
            />
            <SwitchField
              label="We're tired"
              description="Favours shorter walks"
              checked={trip.preferences.tired}
              onChange={(tired) => dispatch({ type: "set-preferences", change: { tired } })}
            />
          </Section>
          <p className="px-1 text-muted text-sm">
            This demo uses a pretend clock. Done, Booking done and Break over move it forward.
          </p>
          <History trip={trip} onUndo={act(() => dispatch({ type: "undo" }))} />
        </Stack>
      </div>
    </>
  );
}

function TimingFacts({ evaluation: { timing } }: { evaluation: Evaluation }) {
  if (!timing) return null;
  const facts = [
    { label: "Walk", value: `${timing.walkMinutes} min` },
    { label: "Wait", value: `${timing.waitMinutes} min` },
    { label: "Ride", value: `${timing.durationMinutes} min` },
    { label: "Finish", value: formatParisTime(timing.finishAt) },
    ...(timing.booking
      ? [
          { label: "Then walk", value: `${timing.booking.walkMinutes} min` },
          { label: "Spare time", value: `${timing.booking.spareMinutes} min` },
        ]
      : []),
  ];
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(max(5.5rem,30%),1fr))] gap-2">
      {facts.map((fact) => (
        <div key={fact.label} className="rounded-xl bg-paper p-3">
          <dt className="text-muted text-xs">{fact.label}</dt>
          <dd className="font-bold text-lg tabular-nums">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Freshness({ result: { freshness } }: { result: Recommendation }) {
  const waits =
    freshness.waits === "unavailable"
      ? "Waits unavailable"
      : `Waits ${freshness.waitsAgeMinutes} min old${freshness.waits === "stale" ? " (out of date, check at the entrance)" : ""}`;
  const weather = freshness.weather === "unavailable" ? "Weather unknown" : "Weather checked";
  return (
    <p
      className={`text-sm ${freshness.waits === "fresh" ? "text-muted" : "font-semibold text-warn"}`}
    >
      {waits}. {weather}.
    </p>
  );
}

const eventLabels = {
  done: "Done",
  skipped: "Skipped",
  "booking-done": "Attended",
  break: "Rested",
};

function History({ trip, onUndo }: { trip: Trip; onUndo: () => void }) {
  if (trip.events.length === 0) return null;
  return (
    <Section title="So far today">
      <ul className="space-y-1">
        {trip.events.map((event) => (
          <li key={`${event.at}-${event.type}-${event.subjectId}`} className="flex gap-3">
            <span className="text-muted tabular-nums">{formatParisTime(event.at)}</span>
            {event.type === "break" ? "Took a break" : `${eventLabels[event.type]}: ${event.label}`}
          </li>
        ))}
      </ul>
      <Button variant="quiet" onClick={onUndo}>
        <Undo2 aria-hidden="true" size={18} /> Undo last
      </Button>
    </Section>
  );
}
