import {
  type Evaluation,
  explain,
  formatParisTime,
  parisDate,
  type Recommendation,
  recommend,
} from "@planner/planning-engine";
import {
  Check,
  Coffee,
  Flag,
  Footprints,
  Hourglass,
  MapPin,
  RefreshCw,
  SkipForward,
  Sparkles,
  Star,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { useClosures } from "../state/closures.ts";
import { UNKNOWN } from "../state/live-store.ts";
import { doneRideIds, useMyDay } from "../state/my-day.ts";
import { openingDay } from "../state/opening-weather.ts";
import { parkHours } from "../state/park-hours.ts";
import { queuesNow } from "../state/queues.ts";
import { resortLive } from "../state/resort-live.ts";
import { rideIdea } from "../state/ride-idea.ts";
import type { Trip, TripAction } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Button, SelectField, SwitchField } from "../ui/controls.tsx";
import { Hero, PageBody } from "../ui/hero.tsx";
import { Section, Stack } from "../ui/layout.tsx";
import { Countdown } from "./countdown.tsx";
import { addToDay } from "./day-adding.tsx";
import { ParkTimes } from "./day-cards.tsx";
import { ExtraMagicCard, extraMagicWords } from "./extra-magic-card.tsx";
import { OpeningWeather } from "./opening-weather.tsx";
import { moodWords, ParkMoodList, QueueTimesLink, useResortState } from "./park-mood.tsx";
import { ParkVibes } from "./park-vibes.tsx";
import { RideIdeaCard } from "./ride-idea-card.tsx";
import { ShowTimes } from "./show-times.tsx";
import { ParkToday } from "./trip/park-choice.tsx";
import { YourDayInShort } from "./your-day.tsx";

const answerCard =
  "-mt-[52px] desk:-mt-[88px] relative grid gap-4 rounded-[28px] border border-transparent bg-surface p-card shadow-scene desk:gap-x-12 desk:lg:grid-cols-[1fr_20rem]";

export function NowScreen() {
  const { trip, snapshot, preferences, recommendation, dispatch } = useTrip();
  // "Show another" and "Take a break" are passing thoughts about this exact situation, so they
  // are forgotten as soon as anything changes.
  const [view, setView] = useState<{ trip: Trip; choice: number; wantsBreak: boolean }>();
  const { choice, wantsBreak } = view?.trip === trip ? view : { choice: 0, wantsBreak: false };
  const show = (change: { choice?: number; wantsBreak?: boolean }) =>
    setView({ trip, choice, wantsBreak, ...change });

  const { state: resort, earlyEntry, now } = useResortState();
  const [practising, setPractising] = useState(false);
  const closed = resort.status === "closed" ? resort : null;
  const ridesMayBeOpen = !closed || closed.mood === "closing-soon";
  const asleep = practising ? null : closed;
  const magicTime = asleep && trip.plan.stay.extraMagicTime !== false ? earlyEntry : null;
  const words = magicTime ? extraMagicWords(magicTime, now) : asleep && moodWords[asleep.mood];
  const MoodIcon = words?.icon;
  const nextOpeningDay = asleep?.mood === "sleeping" ? openingDay(asleep.parks) : null;
  const notices = resort.status === "normal" ? resort.notices : [];

  const hasTrip = trip.stage === "own";
  const doneToday = doneRideIds(useMyDay().entries, parisDate(now));
  const [passedOver, setPassedOver] = useState<string[]>([]);
  const hours = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const queues = queuesNow(live, Date.parse(now));
  const idea = hasTrip ? null : rideIdea(queues, hours, now, passedOver, doneToday);
  const findingIdea =
    !hasTrip && (resort.status === "checking" || (!closed && queues.status === "checking"));
  const closures = useClosures(ridesMayBeOpen ? queues : UNKNOWN, now);
  const [closuresSettled, setClosuresSettled] = useState(false);
  if (!closuresSettled && !closures.isChecking) setClosuresSettled(true);
  const settling = resort.status === "checking" || findingIdea ? "settling" : "";

  const result = wantsBreak ? recommend(snapshot, preferences, { wantsBreak }) : recommendation;
  const { decision } = result;
  const { headline, body } = explain(result, snapshot, choice);
  const chosen = decision.kind === "activity" ? decision.ranked[choice] : undefined;

  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  useEffect(() => {
    if (focusRequest > 0) headingRef.current?.focus();
  }, [focusRequest]);
  const [eventsBeforeAction, setEventsBeforeAction] = useState<number>();
  const justRecorded =
    eventsBeforeAction !== undefined && trip.events.length > eventsBeforeAction
      ? trip.events.at(-1)
      : undefined;
  /** After an action the buttons change, so move focus to the new answer and have it read out. */
  const act = (action: () => void) => () => {
    action();
    setFocusRequest((n) => n + 1);
  };
  const record = (action: TripAction) =>
    act(() => {
      setEventsBeforeAction(trip.events.length);
      dispatch(action);
    });
  const undo = act(() => dispatch({ type: "undo" }));

  const generalHeadline = findingIdea ? "Finding you a ride" : "What’s on in the parks";

  return (
    <>
      <Hero size="home" mood={magicTime ? "opening-soon" : asleep?.mood}>
        <div className={`space-y-1 desk:space-y-2 ${settling}`}>
          <Countdown />
          <h1 tabIndex={-1} className="flex items-center gap-2 font-semibold text-lg desk:text-xl">
            {MoodIcon && <MoodIcon aria-hidden="true" size={22} className="shrink-0" />}
            {words?.label ?? (hasTrip || idea || findingIdea ? "What next?" : "Right now")}
          </h1>
          <h2
            id="answer"
            ref={headingRef}
            tabIndex={-1}
            className="text-balance font-bold text-4xl leading-tight tracking-tight desk:text-6xl desk:leading-none"
          >
            {words?.headline ?? (hasTrip ? headline : (idea?.headline ?? generalHeadline))}
          </h2>
        </div>
      </Hero>
      <div className={settling}>
        <PageBody>
          {magicTime ? (
            <section aria-labelledby="answer" className={answerCard}>
              <div className="min-w-0 desk:lg:col-span-2">
                <ExtraMagicCard magicTime={magicTime} now={now} />
              </div>
            </section>
          ) : asleep ? (
            <section aria-labelledby="answer" className={answerCard}>
              <div className="min-w-0 space-y-3">
                <p>{moodWords[asleep.mood].body}</p>
                <ParkMoodList parks={asleep.parks} now={now} />
              </div>
              {(asleep.mood === "opening-soon" || nextOpeningDay || hasTrip) && (
                <div className="grid content-center gap-4">
                  {nextOpeningDay && <OpeningWeather day={nextOpeningDay} now={now} />}
                  {asleep.mood === "opening-soon" && <QueueTimesLink />}
                  {hasTrip && (
                    <Button onClick={act(() => setPractising(true))}>
                      <Sparkles aria-hidden="true" size={20} /> Try a practice suggestion
                    </Button>
                  )}
                </div>
              )}
            </section>
          ) : idea ? (
            <section aria-labelledby="answer" className={answerCard}>
              {notices.length > 0 && (
                <div className="border-line border-b pb-2 desk:lg:col-span-2">
                  <ParkMoodList parks={notices} now={now} />
                </div>
              )}
              <RideIdeaCard
                idea={idea}
                onBeenOnIt={act(() =>
                  addToDay({ kind: "ride", placeId: idea.ride.id, name: idea.ride.name }, "now"),
                )}
                onShowAnother={(passOver) => act(() => setPassedOver(passOver))()}
              />
            </section>
          ) : findingIdea ? (
            <section aria-labelledby="answer" className={answerCard}>
              <p className="min-h-[15rem] text-muted desk:min-h-[9rem]">
                Checking the live queues.
              </p>
            </section>
          ) : !hasTrip ? (
            <div className="desk:h-2" />
          ) : (
            <section aria-labelledby="answer" className={answerCard}>
              {justRecorded && (
                <div className="flex items-center justify-between gap-x-3 border-line border-b pb-2 desk:lg:col-span-2">
                  <p className="wrap-anywhere min-w-0 text-sm">{describeEvent(justRecorded)}</p>
                  <Button variant="quiet" onClick={undo}>
                    <Undo2 aria-hidden="true" size={18} /> Undo
                  </Button>
                </div>
              )}
              {notices.length > 0 && (
                <div className="border-line border-b pb-2 desk:lg:col-span-2">
                  <ParkMoodList parks={notices} now={now} />
                  <p className="text-muted text-sm">
                    These hours are real. The suggestion below is practice and does not use them
                    yet.
                  </p>
                </div>
              )}
              {closed && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 border-line border-b pb-2 desk:lg:col-span-2">
                  <p className="font-semibold">
                    Practice only. {moodWords[closed.mood].headline}, so this uses a made-up clock.
                  </p>
                  <Button variant="quiet" onClick={act(() => setPractising(false))}>
                    Back to the real parks
                  </Button>
                </div>
              )}
              <div className="min-w-0 space-y-3 desk:space-y-5">
                {chosen?.timing && <TimingTrail evaluation={chosen} />}
                <p>{body}</p>
                <Freshness result={result} />
              </div>

              <div className="grid grid-cols-[repeat(auto-fit,minmax(max(7.5rem,40%),1fr))] content-center gap-2 *:first:col-span-full *:last:even:col-span-full">
                {chosen?.timing && (
                  <>
                    <Button
                      variant="primary"
                      onClick={record({
                        type: "complete-activity",
                        id: chosen.activity.id,
                        label: chosen.activity.name,
                        areaId: chosen.activity.areaId,
                        finishAt: chosen.timing?.finishAt ?? snapshot.now,
                      })}
                    >
                      <Check aria-hidden="true" size={20} /> Done
                    </Button>
                    <Button
                      onClick={record({
                        type: "skip-activity",
                        id: chosen.activity.id,
                        label: chosen.activity.name,
                      })}
                    >
                      <SkipForward aria-hidden="true" size={20} /> Skip today
                    </Button>
                  </>
                )}
                {decision.kind === "activity" && decision.ranked.length > 1 && (
                  <Button
                    onClick={act(() => show({ choice: (choice + 1) % decision.ranked.length }))}
                  >
                    <RefreshCw aria-hidden="true" size={20} /> Show another
                  </Button>
                )}
                {decision.kind === "head-to-booking" && (
                  <Button
                    variant="primary"
                    onClick={record({
                      type: "complete-booking",
                      booking: decision.route.commitment,
                      arriveAt: decision.route.arriveAt ?? snapshot.now,
                    })}
                  >
                    <Check aria-hidden="true" size={20} /> Booking done
                  </Button>
                )}
                {decision.kind === "take-a-break" ? (
                  <Button
                    variant="primary"
                    onClick={record({ type: "finish-break", until: decision.until })}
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
                <Link
                  viewTransition
                  to="/trip#people"
                  className="-mx-2 inline-block rounded-lg px-2 py-2 font-semibold text-accent underline"
                >
                  Add heights on the Trip screen
                </Link>
              )}
            </section>
          )}

          <YourDayInShort />
          {ridesMayBeOpen && <ParkVibes queues={queues} closures={closures.byPark} now={now} />}
          <div className={closuresSettled ? "" : "settling [--settle-after:4s]"}>
            <Stack>
              {hasTrip && (
                <div className="grid items-start gap-4 desk:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))] desk:gap-6">
                  <Section title="Where you are" icon={MapPin}>
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(18rem,100%),1fr))] gap-x-12">
                      <ParkToday />
                      <SelectField
                        label="Current area"
                        value={trip.currentAreaId}
                        options={snapshot.areas}
                        onChange={(areaId) => dispatch({ type: "set-area", areaId })}
                      />
                      <SwitchField
                        label="We're tired"
                        description="Favours shorter walks"
                        checked={trip.plan.preferences.tired}
                        onChange={(tired) =>
                          dispatch({ type: "set-preferences", change: { tired } })
                        }
                      />
                    </div>
                    <p className="mt-2 text-muted text-sm">
                      The suggestion on this page still uses made-up queues, hours and its own
                      clock, which Done, Booking done and Break over move forward. Park vibes, park
                      times and show times are real, and count from the real time in Paris.
                    </p>
                  </Section>
                  <History trip={trip} onUndo={undo} />
                </div>
              )}
              <SparkleHeading>
                {hasTrip ? "The rest of your day" : "Today in the parks"}
              </SparkleHeading>
              <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6 desk:lg:grid-cols-3">
                <ParkTimes />
                <ShowTimes />
              </div>
            </Stack>
          </div>
        </PageBody>
      </div>
    </>
  );
}

function SparkleHeading({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-3 pt-3 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
      <Sparkles aria-hidden="true" size={20} className="shrink-0 text-accent" />
      <h2 className="text-center font-bold text-2xl">{children}</h2>
      <Sparkles aria-hidden="true" size={20} className="shrink-0 text-accent" />
    </div>
  );
}

function TimingTrail({ evaluation: { timing } }: { evaluation: Evaluation }) {
  if (!timing) return null;
  const steps = [
    { label: "Walk", value: timing.walkMinutes, unit: "min", icon: Footprints },
    { label: "Wait", value: timing.waitMinutes, unit: "min", icon: Hourglass },
    { label: "Ride", value: timing.durationMinutes, unit: "min", icon: Sparkles, highlight: true },
    ...(timing.booking
      ? [
          { label: "Then walk", value: timing.booking.walkMinutes, unit: "min", icon: Footprints },
          {
            label: "Spare",
            value: timing.booking.spareMinutes,
            unit: "min",
            icon: Star,
            highlight: true,
          },
        ]
      : [
          {
            label: "Finish",
            value: formatParisTime(timing.finishAt),
            unit: undefined,
            icon: Flag,
            highlight: true,
          },
        ]),
  ];
  return (
    <div className="@container">
      <dl className="grid grid-cols-3 gap-y-4 overflow-x-clip text-center @min-[15.5rem]:auto-cols-fr @min-[15.5rem]:grid-flow-col @min-[15.5rem]:grid-cols-none">
        {steps.map(({ label, value, unit, icon: Icon, highlight }) => (
          <div
            key={label}
            className="relative after:absolute after:top-[18px] after:left-[calc(50%+24px)] after:w-[calc(100%-48px)] after:border-field after:border-t-4 after:border-dotted last:after:hidden desk:after:top-[24px] desk:after:left-[calc(50%+32px)] desk:after:w-[calc(100%-64px)]"
          >
            <dt className="whitespace-nowrap text-muted text-xs desk:text-sm">
              <span
                className={`mx-auto mb-1.5 grid size-[40px] place-items-center rounded-full desk:size-[52px] ${highlight ? "bg-accent bg-linear-to-br from-accent to-accent-end text-on-accent" : "bg-paper text-accent"}`}
              >
                <Icon aria-hidden="true" size={22} />
              </span>
              {label}
            </dt>
            <dd className="font-bold text-2xl tabular-nums leading-tight desk:text-xl">
              {value}
              {unit && (
                <>
                  {" "}
                  <span className="block font-normal text-muted text-sm desk:inline desk:font-bold desk:text-ink desk:text-xl">
                    {unit}
                  </span>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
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

const describeEvent = ({ type, label }: Trip["events"][number]) =>
  type === "break" ? "Took a break" : `${eventLabels[type]}: ${label}`;

function History({ trip, onUndo }: { trip: Trip; onUndo: () => void }) {
  if (trip.events.length === 0) return null;
  return (
    <Section title="So far today">
      <ul className="space-y-1">
        {trip.events.map((event) => (
          <li key={`${event.at}-${event.type}-${event.subjectId}`} className="flex gap-3">
            <span className="text-muted tabular-nums">{formatParisTime(event.at)}</span>
            {describeEvent(event)}
          </li>
        ))}
      </ul>
      <Button variant="quiet" onClick={onUndo}>
        <Undo2 aria-hidden="true" size={18} /> Undo last
      </Button>
    </Section>
  );
}
