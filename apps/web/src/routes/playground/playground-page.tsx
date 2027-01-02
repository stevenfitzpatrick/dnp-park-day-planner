import {
  compareEvaluations,
  type Evaluation,
  explain,
  formatParisTime,
  noOwnPicks,
  recommend,
} from "@planner/planning-engine";
import { Fragment, useState } from "react";
import { PageBody, PageTitle } from "@/app/layout/hero.tsx";
import { toPlannerIds, useFavourites } from "@/features/rides/state/favourites.ts";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import type { Trip } from "@/features/trips/utils/trip.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { Badge, Section } from "@/shared/components/ui/layout.tsx";
import { NumberField } from "@/shared/components/ui/number-field.tsx";
import { SelectField } from "@/shared/components/ui/select.tsx";
import { SwitchField } from "@/shared/components/ui/switch-field.tsx";
import { TimeField } from "@/shared/components/ui/time-field.tsx";

const statusOptions = [
  { id: "open", name: "Open" },
  { id: "closed", name: "Closed" },
  { id: "down", name: "Down" },
  { id: "unknown", name: "Unknown" },
] as const;

export function PlaygroundScreen() {
  const { trip, snapshot, dispatch } = useTrip();
  const { rideIds } = useFavourites();
  const recommendation = recommend(snapshot, {
    ...trip.plan.preferences,
    ...noOwnPicks,
    favouriteIds: toPlannerIds(rideIds),
  });
  // Changing the key gives every field a fresh start, including any showing an error.
  const [resets, setResets] = useState(0);
  const answer = explain(recommendation, snapshot);
  const evaluations = recommendation.evaluations.toSorted(
    (a, b) => Number(b.feasible) - Number(a.feasible) || compareEvaluations(a, b),
  );
  return (
    <>
      <PageTitle title="Playground">
        Change the conditions and see why the answer changes. This is a made-up day. The Now screen
        uses the same planner with the live parks.
      </PageTitle>
      <PageBody>
        <section
          aria-label="Current answer"
          aria-live="polite"
          className="rounded-3xl border border-field bg-night p-card text-white"
        >
          <p className="font-bold text-lg">{answer.headline}</p>
          <p className="mt-1">{answer.body}</p>
        </section>
        <Button
          onClick={() => {
            dispatch({ type: "reset" });
            setResets((n) => n + 1);
          }}
        >
          Reset scenario
        </Button>

        <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6 desk:xl:grid-cols-3">
          <Fragment key={resets}>
            <Section title="Conditions">
              <TimeField
                label="Time now"
                value={formatParisTime(trip.now)}
                onChange={(time) => dispatch({ type: "set-time", time })}
              />
              <FeedControls trip={trip} />
            </Section>

            <Section title="Rides">
              <ul>
                {snapshot.activities.map((activity) => {
                  const condition = trip.conditions[activity.id];
                  return (
                    <li key={activity.id} className="border-line border-t py-3 first:border-t-0">
                      <p className="font-semibold">{activity.name}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <SelectField
                          label={`${activity.name} status`}
                          hideLabel
                          value={condition?.status ?? "unknown"}
                          options={[...statusOptions]}
                          onChange={(status) =>
                            dispatch({ type: "set-condition", id: activity.id, change: { status } })
                          }
                        />
                        <NumberField
                          label={`${activity.name} wait`}
                          hideLabel
                          unit="min"
                          value={condition?.waitMinutes ?? null}
                          min={0}
                          max={240}
                          onChange={(waitMinutes) =>
                            dispatch({
                              type: "set-condition",
                              id: activity.id,
                              change: { waitMinutes },
                            })
                          }
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Section>
          </Fragment>

          <div className="desk:col-span-2 desk:xl:col-span-1">
            <Section title="Why">
              <p className="mb-2 text-muted text-sm">
                Scores are in minutes: a favourite worth +30 is worth 30 more minutes of queueing.
                Rules {recommendation.ruleVersion}.
              </p>
              <ul>
                {evaluations.map((evaluation) => (
                  <EvaluationRow
                    key={evaluation.activity.id}
                    evaluation={evaluation}
                    now={trip.now}
                  />
                ))}
              </ul>
            </Section>
          </div>
        </div>
      </PageBody>
    </>
  );
}

function FeedControls({ trip }: { trip: Trip }) {
  const { dispatch } = useTrip();
  const { rainFrom, available } = trip.weather;
  return (
    <>
      <SwitchField
        label="Wait feed working"
        checked={trip.waits.available}
        onChange={(value) => dispatch({ type: "set-waits", change: { available: value } })}
      />
      <NumberField
        label="Age of waits"
        unit="min"
        value={trip.waits.ageMinutes}
        min={0}
        max={120}
        onChange={(ageMinutes) => {
          if (ageMinutes !== null) dispatch({ type: "set-waits", change: { ageMinutes } });
        }}
      />
      <SwitchField
        label="Weather feed working"
        checked={available}
        onChange={(value) => dispatch({ type: "set-weather", available: value })}
      />
      <SwitchField
        label="Rain expected"
        checked={rainFrom !== null}
        onChange={(rain) =>
          dispatch({ type: "set-rain", time: rain ? formatParisTime(trip.now) : null })
        }
      />
      {rainFrom && (
        <TimeField
          label="Rain starts"
          value={formatParisTime(rainFrom)}
          onChange={(time) => dispatch({ type: "set-rain", time })}
        />
      )}
    </>
  );
}

function EvaluationRow({ evaluation, now }: { evaluation: Evaluation; now: string }) {
  const { activity, feasible, issues, timing, score, scoreParts } = evaluation;
  const verdict = feasible
    ? ({ tone: "good", label: "Fits" } as const)
    : issues.some((issue) => issue.type === "rejection")
      ? ({ tone: "bad", label: "Ruled out" } as const)
      : ({ tone: "warn", label: "Can't tell" } as const);
  return (
    <li className="space-y-1 border-line border-t py-3 first:border-t-0">
      <div className="flex items-start justify-between gap-x-3">
        <p className="font-semibold">{activity.name}</p>
        <span className="shrink-0">
          <Badge tone={verdict.tone}>{verdict.label}</Badge>
        </span>
      </div>
      {issues.length > 0 && (
        <ul className="list-disc pl-5 text-sm">
          {issues.map((issue) => (
            <li key={issue.code + issue.detail}>{issue.detail}</li>
          ))}
        </ul>
      )}
      {timing && (
        <p className="text-muted text-sm tabular-nums">
          {formatParisTime(now)} + {timing.walkMinutes} walk
          {timing.gateMinutes > 0 && ` + ${timing.gateMinutes} until opening`} +{" "}
          {timing.waitMinutes} wait + {timing.durationMinutes} ride ={" "}
          {formatParisTime(timing.finishAt)}
          {timing.booking &&
            `; + ${timing.booking.walkMinutes} walk = ${formatParisTime(timing.booking.arriveAt)}, ${timing.booking.spareMinutes} spare`}
        </p>
      )}
      {feasible && (
        <p className="text-muted text-sm tabular-nums">
          Score {score}:{" "}
          {scoreParts.map((p) => `${p.factor} ${p.points > 0 ? "+" : ""}${p.points}`).join(", ") ||
            "no adjustments"}
        </p>
      )}
    </li>
  );
}
