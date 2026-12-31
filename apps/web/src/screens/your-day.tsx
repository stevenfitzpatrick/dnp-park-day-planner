import { formatParisTime } from "@planner/planning-engine";
import { Check, ChevronRight, Plus, Route } from "lucide-react";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { Link } from "react-router";
import { useToday } from "../state/clock.ts";
import { useTrip } from "../state/trip-context.tsx";
import { useLook } from "../try-agent/settings.ts";
import { Button } from "../ui/controls.tsx";
import { Section } from "../ui/layout.tsx";
import { markDone } from "./day-adding.tsx";
import { ComingUpItems, DoneItems, ItemDetail, ItemPicture, useDayPlan } from "./day-items.tsx";
import { QuickAdd } from "./quick-add.tsx";

const PlanTogether = lazy(async () => ({
  default: (await import("../try-agent/plan-together.tsx")).PlanTogether,
}));

function AddSomething({ primary = false }: { primary?: boolean }) {
  const today = useToday();
  const [isOpen, setOpen] = useState(false);
  const look = useLook();
  return (
    <>
      <Button variant={primary ? "primary" : "secondary"} onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" size={20} /> {look === "2" ? "Add or ask" : "Add something"}
      </Button>
      {look === "4" && (
        <Suspense>
          <PlanTogether />
        </Suspense>
      )}
      <QuickAdd day={today} open={isOpen} onOpenChange={setOpen} />
    </>
  );
}

const linkClass =
  "-mx-2 inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-accent underline underline-offset-4";

function useIsTripDay(day: string) {
  const { stage, plan } = useTrip().trip;
  if (stage !== "own") return false;
  return !plan.dates || (day >= plan.dates.first && day <= plan.dates.last);
}

export function YourDayInShort({ shownAboveId }: { shownAboveId: string | null }) {
  const today = useToday();
  const { done, ahead } = useDayPlan(today);
  const isTripDay = useIsTripDay(today);
  if (!isTripDay && done.length + ahead.length === 0) return null;
  const others = ahead.filter(({ id }) => id !== shownAboveId);
  const chosen = others.findLast(({ at }) => at === null);
  const timed = others.find(({ at }) => at !== null);
  const upNext = [chosen, timed].flatMap((item) => item ?? []);
  return (
    <Section
      title="Your day"
      icon={Route}
      action={
        <Link
          viewTransition
          to="/today#your-day"
          className="mr-2 inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 font-semibold text-accent text-sm hover:bg-paper"
        >
          Whole day <ChevronRight aria-hidden="true" size={18} />
        </Link>
      }
    >
      <div className="grid items-center gap-x-12 gap-y-3 desk:grid-cols-2">
        {upNext.length > 0 ? (
          <ul className="space-y-2">
            {upNext.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-1">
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
                {item.at === null && item.entry && (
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
  const today = useToday();
  const { done, ahead } = useDayPlan(today);
  const hasTrip = useTrip().trip.stage === "own";
  const isEmpty = done.length + ahead.length === 0;
  const bookingsLink = hasTrip && (
    <Link viewTransition to="/trip#bookings" className={linkClass}>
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
              {!hasTrip && " No trip needed."}
            </p>
          </div>
          <AddSomething primary />
          {bookingsLink}
        </div>
      </Section>
    );
  const comingUp = (
    <ComingUpPart>
      {ahead.length > 0 ? (
        <ComingUpItems items={ahead} />
      ) : (
        <p className="border-line border-t py-2.5 text-muted">Nothing else planned today.</p>
      )}
      {bookingsLink}
    </ComingUpPart>
  );
  return (
    <Section
      title="Your day"
      icon={Route}
      action={
        wide && (
          <div className="flex gap-2 pr-2">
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
        <div className="mt-2 grid gap-2">
          <AddSomething primary />
        </div>
      )}
    </Section>
  );
}

function ComingUpPart({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h3 className="pb-2 font-bold text-title">Coming up</h3>
      {children}
    </div>
  );
}
