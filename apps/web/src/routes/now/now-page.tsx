import type { Stage } from "@planner/planning-engine";
import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Hero, PageBody } from "@/app/layout/hero.tsx";
import { useTickingOff } from "@/features/day-plan/components/day-adding.tsx";
import { YourDayInShort } from "@/features/day-plan/components/your-day.tsx";
import { ShowTimes } from "@/features/entertainment/components/show-times.tsx";
import { EatOrRide } from "@/features/recommendations/components/eat-or-ride.tsx";
import { FirstRide, Suggestion } from "@/features/recommendations/components/suggestion.tsx";
import { useWhatsNext } from "@/features/recommendations/hooks/use-whats-next.ts";
import { sayAppetite } from "@/features/recommendations/state/appetite.ts";
import { passedOver } from "@/features/recommendations/state/passed-over.ts";
import { ParkTimes } from "@/features/resort/components/day-cards.tsx";
import { useClosures } from "@/features/rides/hooks/use-closures.ts";
import { useLiveQueues } from "@/features/rides/hooks/use-live-queues.ts";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import { openingDay } from "@/features/weather/utils/opening-weather.ts";
import { UNKNOWN } from "@/services/live-store.ts";
import { Stack } from "@/shared/components/ui/layout.tsx";
import { Countdown } from "./components/countdown.tsx";
import { ExtraMagicCard, extraMagicWords } from "./components/extra-magic-card.tsx";
import { OpeningWeather } from "./components/opening-weather.tsx";
import {
  moodWords,
  ParkMoodList,
  QueueTimesLink,
  useResortState,
} from "./components/park-mood.tsx";
import { ParkVibes } from "./components/park-vibes.tsx";

const answerCard =
  "-mt-[52px] desk:-mt-[88px] relative grid gap-4 rounded-[28px] border border-transparent bg-surface p-card shadow-scene desk:gap-x-12 desk:lg:grid-cols-[1fr_25rem]";

const stageLabels: Record<Stage, string> = {
  suggestion: "What next?",
  "next-stop": "Your next stop",
  "under-way": "Happening now",
};

const CLOSING_SOON = "closing-soon";

export function NowScreen() {
  const { trip } = useTrip();
  const hasTrip = trip.stage === "own";
  const { state: resort, earlyEntry, now } = useResortState();
  const closed = resort.status === "closed" ? resort : null;
  const asleep = closed?.mood === CLOSING_SOON ? null : closed;
  const magicTime = asleep && trip.plan.stay.extraMagicTime !== false ? earlyEntry : null;
  const words = magicTime ? extraMagicWords(magicTime, now) : closed && moodWords[closed.mood];
  const MoodIcon = words?.icon;
  const nextOpeningDay = asleep?.mood === "sleeping" ? openingDay(asleep.parks) : null;
  const notices = closed ? closed.parks : resort.status === "normal" ? resort.notices : [];

  const { next, isChecking } = useWhatsNext(now);
  const isFinding = !asleep && (resort.status === "checking" || isChecking);
  const { queues } = useLiveQueues();
  const closures = useClosures(asleep ? UNKNOWN : queues, now);
  const [closuresSettled, setClosuresSettled] = useState(false);
  if (!closuresSettled && !closures.isChecking) setClosuresSettled(true);
  const settling = resort.status === "checking" || isFinding ? "settling" : "";

  const { letGo } = useTickingOff();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  useEffect(() => {
    if (focusRequest > 0) headingRef.current?.focus();
  }, [focusRequest]);
  const focusAnswer = () => setFocusRequest((n) => n + 1);
  const skip = () => {
    if (next) passedOver.replace(next.passOverNext, Date.parse(now));
    if (next?.dayItemId) letGo(next.dayItemId);
    focusAnswer();
  };

  const headline = isFinding ? "Finding what’s next" : (next?.headline ?? "What’s on in the parks");

  return (
    <>
      <Hero size="home" mood={magicTime ? "opening-soon" : closed?.mood}>
        <div className={`space-y-1 desk:space-y-2 ${settling}`}>
          <Countdown />
          <h1 tabIndex={-1} className="flex items-center gap-2 font-semibold text-lg desk:text-xl">
            {MoodIcon && <MoodIcon aria-hidden="true" size={22} className="shrink-0" />}
            {words?.label ??
              stageLabels[isFinding ? "suggestion" : (next?.result.stage ?? "suggestion")]}
          </h1>
          <h2
            id="answer"
            ref={headingRef}
            tabIndex={-1}
            className="text-balance font-bold text-4xl leading-tight tracking-tight desk:text-6xl desk:leading-none"
          >
            {asleep ? words?.headline : headline}
          </h2>
        </div>
      </Hero>
      <div className={settling}>
        <PageBody>
          <section aria-labelledby="answer" className={answerCard}>
            {magicTime ? (
              <div className="min-w-0 desk:lg:col-span-2">
                <ExtraMagicCard magicTime={magicTime} now={now} />
              </div>
            ) : asleep ? (
              <>
                <div className="min-w-0 space-y-3">
                  <FirstRide next={next} />
                  <ParkMoodList parks={asleep.parks} now={now} />
                </div>
                <div className="grid content-center gap-4">
                  {nextOpeningDay && <OpeningWeather day={nextOpeningDay} now={now} />}
                  {asleep.mood === "opening-soon" && <QueueTimesLink />}
                </div>
              </>
            ) : (
              <>
                {notices.length > 0 && (
                  <div className="border-line border-b pb-2 desk:lg:col-span-2">
                    <ParkMoodList parks={notices} now={now} />
                  </div>
                )}
                {isFinding ? (
                  <p className="min-h-[9.5rem] text-muted desk:min-h-[4rem]">
                    Checking the queues, shows and restaurants.
                  </p>
                ) : next ? (
                  <>
                    <Suggestion next={next} onSkip={skip} onMoved={focusAnswer} />
                    {next.instead && (
                      <div className="min-w-0 desk:lg:col-span-2">
                        <EatOrRide
                          instead={next.instead}
                          onSay={(appetite) => {
                            sayAppetite(appetite, now);
                            focusAnswer();
                          }}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <p>
                    We can’t reach the live park times right now, so there is no suggestion. It will
                    come back by itself.
                  </p>
                )}
              </>
            )}
          </section>

          <YourDayInShort shownAboveId={asleep || isFinding ? null : (next?.dayItemId ?? null)} />
          {!asleep && <ParkVibes queues={queues} closures={closures.byPark} now={now} />}
          <div className={closuresSettled ? "" : "settling [--settle-after:4s]"}>
            <Stack>
              <SparkleHeading>
                {hasTrip ? "The rest of your day" : "Today in the parks"}
              </SparkleHeading>
              <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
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
