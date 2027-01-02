import { formatParisTime } from "@planner/planning-engine";
import { Check, ChevronRight, Route, Ticket } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { TripTrail } from "@/features/trips/components/trip-trail.tsx";
import { useTrips } from "@/features/trips/state/trip-context.tsx";
import { tripCovering } from "@/features/trips/state/trip-store.ts";
import { Button, RowButton } from "@/shared/components/ui/button.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { focusHeadingInside } from "@/shared/utils/focus.ts";
import { useHopesOn } from "../hooks/use-wish-list.ts";
import { useTickingOff } from "./day-adding.tsx";
import { ComingUpItems, DoneItems, ItemDetail, ItemPicture, useDayPlan } from "./day-items.tsx";
import { HopingToRideToday } from "./hoping-to-ride.tsx";
import { QuickAdd } from "./quick-add.tsx";

const PART_ID = "your-day";

const rowClass = "flex min-h-[64px] items-center gap-4 py-2";
const roundClass = "grid size-[40px] shrink-0 place-items-center rounded-full";

function AddRows({ tripId, wide }: { tripId: string | undefined; wide: boolean }) {
  const today = useToday();
  const [isOpen, setOpen] = useState(false);
  return (
    <div
      className={`mt-3 grid divide-y divide-line border-line border-y ${wide && tripId ? "desk:grid-cols-2 desk:gap-x-12 desk:divide-y-0" : ""}`}
    >
      <div>
        <RowButton onPress={() => setOpen(true)} className={rowClass}>
          <span className={`${roundClass} bg-accent text-on-accent`}>
            <Check aria-hidden="true" size={20} />
          </span>
          <RowWords title="I did something" detail="A ride, meal or show" />
        </RowButton>
      </div>
      {tripId && (
        <div>
          <Link
            viewTransition
            to={`/trip?trip=${tripId}#bookings`}
            className={`card-row rounded-xl hover:bg-paper ${rowClass}`}
          >
            <span className={`${roundClass} bg-paper text-accent`}>
              <Ticket aria-hidden="true" size={20} />
            </span>
            <RowWords title="I booked something" detail="A table or other reservation" />
          </Link>
        </div>
      )}
      <QuickAdd day={today} open={isOpen} onOpenChange={setOpen} />
    </div>
  );
}

function RowWords({ title, detail }: { title: string; detail: string }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-accent">{title}</span>{" "}
        <span className="block text-muted text-sm">{detail}</span>
      </span>
      <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-accent" />
    </>
  );
}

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
        </div>
        <AddRows tripId={trip?.id} wide={wide} />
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
      {hopes.length > 0 && (
        <HopingToRideToday
          hopes={hopes}
          onTicked={() => focusHeadingInside(document.getElementById(PART_ID))}
        />
      )}
    </div>
  );
  return (
    <Section title="Your day" icon={Route}>
      <div
        className={`grid items-start gap-x-12 gap-y-3 ${wide && done.length > 0 ? "pt-2 desk:grid-cols-2" : ""}`}
      >
        <DoneItems items={done} isToday startOpen />
        {comingUp}
      </div>
      <AddRows tripId={trip?.id} wide={wide} />
    </Section>
  );
}
