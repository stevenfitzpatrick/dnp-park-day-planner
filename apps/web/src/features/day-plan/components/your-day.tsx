import { formatParisTime } from "@planner/planning-engine";
import { Check, ChevronRight, Plus, Route } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { TripTrail } from "@/features/trips/components/trip-trail.tsx";
import { useTrips } from "@/features/trips/state/trip-context.tsx";
import { tripCovering } from "@/features/trips/state/trip-store.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { focusHeadingInside } from "@/shared/utils/focus.ts";
import { useHopesOn } from "../hooks/use-wish-list.ts";
import { useTickingOff } from "./day-adding.tsx";
import { ComingUpItems, DoneItems, ItemDetail, ItemPicture, useDayPlan } from "./day-items.tsx";
import { HopingToRideToday } from "./hoping-to-ride.tsx";
import { QuickAdd } from "./quick-add.tsx";

const PART_ID = "your-day";

function AddSomething({ primary = false }: { primary?: boolean }) {
  const today = useToday();
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button variant={primary ? "primary" : "secondary"} onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" size={20} /> Add something
      </Button>
      <QuickAdd day={today} open={isOpen} onOpenChange={setOpen} />
    </>
  );
}

const linkClass =
  "-mx-2 inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-accent underline underline-offset-4";

const useTripFor = (day: string) => tripCovering(useTrips().state, day);

export function YourDayInShort({ shownAboveId }: { shownAboveId: string | null }) {
  const today = useToday();
  const { done, ahead } = useDayPlan(today);
  const { markDone } = useTickingOff();
  const dates = useTripFor(today)?.trip.plan.dates;
  if (!dates) return null;
  const nextStop = ahead.find(({ id }) => id === shownAboveId);
  const others = ahead.filter((item) => item !== nextStop);
  const chosen = others.findLast(({ at }) => at === null);
  const timed = others.find(({ at }) => at !== null);
  const upNext = [nextStop, chosen, timed].flatMap((item) => item ?? []);
  return (
    <Section
      title="Your day"
      icon={Route}
      action={
        <Link
          viewTransition
          to={`/today#${PART_ID}`}
          className="mr-2 inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 font-semibold text-accent text-sm hover:bg-paper"
        >
          Whole day <ChevronRight aria-hidden="true" size={18} />
        </Link>
      }
    >
      <TripTrail dates={dates} today={today} />
      <div className="grid items-center gap-x-12 gap-y-3 desk:grid-cols-2">
        {upNext.length > 0 ? (
          <ul>
            {upNext.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-4 border-line border-t py-2.5 first:border-t-0"
              >
                <ItemPicture item={item} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="wrap-anywhere font-semibold text-lg leading-snug first-letter:uppercase">
                    {item.name}
                  </p>
                  <ItemDetail item={item} />
                </div>
                {item.at && (
                  <time dateTime={item.at} className="font-bold text-2xl tabular-nums">
                    {formatParisTime(item.at)}
                  </time>
                )}
                {item.at === null && item.entry && item !== nextStop && (
                  <Button onClick={() => markDone(item.entry)}>
                    <Check aria-hidden="true" size={20} />
                    <span>
                      Done <span className="sr-only">{item.name}</span>
                    </span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-1 text-muted">
            {done.length + ahead.length > 0
              ? "Nothing else planned today."
              : "Nothing planned today. Tap + when you've done something."}
          </p>
        )}
        <DoneItems items={done} isToday startOpen={false} />
      </div>
    </Section>
  );
}

export function YourDay({ wide = false }: { wide?: boolean }) {
  const { hash } = useLocation();
  return (
    <div
      id={PART_ID}
      ref={hash === `#${PART_ID}` ? focusHeadingInside : undefined}
      className="-scroll-mt-[24px] desk:-scroll-mt-[48px]"
    >
      <WholeDay wide={wide} />
    </div>
  );
}

function WholeDay({ wide }: { wide: boolean }) {
  const today = useToday();
  const { done, ahead } = useDayPlan(today);
  const hopes = useHopesOn(today);
  const trip = useTripFor(today);
  const isEmpty = done.length + ahead.length + hopes.length === 0;
  const bookingsLink = trip && (
    <Link viewTransition to={`/trip?trip=${trip.id}#bookings`} className={linkClass}>
      Add or change bookings
    </Link>
  );
  if (isEmpty)
    return (
      <Section title="Your day" icon={Route}>
        <div className="grid justify-items-center gap-3 py-2 text-center">
          <span className="grid size-[56px] place-items-center rounded-full bg-paper text-accent">
            <Route aria-hidden="true" size={26} />
          </span>
          <div className="max-w-[24rem]">
            <h3 className="font-bold text-lg">Nothing here yet</h3>
            <p className="text-muted">
              Tap + beside any ride, show or restaurant and it lands here.
              {!trip && " Your first one starts a trip for today."}
            </p>
          </div>
          <AddSomething primary />
          {bookingsLink}
        </div>
      </Section>
    );
  const comingUp = (
    <div className="min-w-0">
      <h3 className="pb-2 font-bold text-title">Coming up</h3>
      {ahead.length > 0 ? (
        <ComingUpItems items={ahead} />
      ) : (
        <p className="border-line border-t py-2.5 text-muted">Nothing else planned today.</p>
      )}
      {bookingsLink}
      {hopes.length > 0 && (
        <HopingToRideToday
          hopes={hopes}
          onTicked={() => focusHeadingInside(document.getElementById(PART_ID))}
        />
      )}
    </div>
  );
  return (
    <Section
      title="Your day"
      icon={Route}
      action={
        wide && (
          <div className="pr-2">
            <AddSomething />
          </div>
        )
      }
    >
      <div
        className={`grid items-start gap-x-12 gap-y-3 ${wide && done.length > 0 ? "pt-2 desk:grid-cols-2" : ""}`}
      >
        <DoneItems items={done} isToday startOpen />
        {comingUp}
      </div>
      {!wide && (
        <div className="mt-2 grid">
          <AddSomething primary />
        </div>
      )}
    </Section>
  );
}
