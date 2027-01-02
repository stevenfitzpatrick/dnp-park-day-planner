import { formatDay, formatParisTime, listDays, parisDate } from "@planner/planning-engine";
import { useRef } from "react";
import { useLocation } from "react-router";
import {
  DoneItems,
  ItemPicture,
  ItemRow,
  useDayPlan,
} from "@/features/day-plan/components/day-items.tsx";
import type { DayItem } from "@/features/day-plan/utils/day-plan.ts";
import { AddButton, TapArea } from "@/shared/components/ui/button.tsx";
import { Badge } from "@/shared/components/ui/layout.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { focusOnMount } from "@/shared/utils/focus.ts";
import { useTrip } from "../state/trip-context.tsx";
import { isDayTrip, noTimes, outsideTripWords } from "../utils/trip.ts";
import { useAddToDaySheet } from "./add-to-day.tsx";
import { BookingRow } from "./booking-row.tsx";
import { DayAddButtons, DayParkHours } from "./day-outlook.tsx";

export function YourDays() {
  const isLinkedTo = useLocation().hash === "#bookings";
  const isDay = isDayTrip(useTrip().trip.plan);
  return (
    <section className="min-w-0 rounded-3xl border border-line bg-surface p-card">
      <h2
        ref={isLinkedTo ? focusOnMount : undefined}
        id="bookings"
        tabIndex={-1}
        className="scroll-mt-40 font-bold text-title text-xl"
      >
        {isDay ? "Your day" : "Your days"}
      </h2>
      <DayList />
    </section>
  );
}

function DayList() {
  const { trip } = useTrip();
  const { dates, bookings } = trip.plan;
  const tripDays = dates ? listDays(dates.first, dates.last) : [];
  const days = [
    ...new Set([...tripDays, ...bookings.map(({ startsAt }) => parisDate(startsAt))]),
  ].toSorted();
  return (
    <ol className="pt-3">
      {days.map((day) => (
        <TripDay key={day} day={day} isInTrip={tripDays.includes(day)} />
      ))}
    </ol>
  );
}

function TripDay({ day, isInTrip }: { day: string; isInTrip: boolean }) {
  const { trip } = useTrip();
  const { dates } = trip.plan;
  const { arrivesAt, leavesAt } = isDayTrip(trip.plan) ? noTimes : trip.plan;
  const { done, ahead, isToday } = useDayPlan(day);
  const today = useToday();
  const adding = useAddToDaySheet(day);
  const canAdd = isInTrip && day >= today;
  const addButton = useRef<HTMLButtonElement>(null);
  const ownDone = done.filter(({ entry }) => entry);
  const listed = [...done.filter(({ booking }) => booking), ...ahead];
  const [, number] = formatDay(day).split(" ");
  return (
    <li className="relative pb-5 before:absolute before:inset-y-0 before:left-[21px] before:w-[2px] before:bg-accent last:pb-0 last:before:hidden">
      <div className="relative flex gap-4">
        <span
          aria-hidden="true"
          className="relative grid size-[44px] shrink-0 place-items-center rounded-full bg-accent font-bold text-lg text-on-accent"
        >
          {number}
        </span>
        <div className="min-w-0 flex-1 pt-2">
          <h3 className="font-bold">{formatDay(day)}</h3>
          {isInTrip ? (
            <DayParkHours day={day} />
          ) : (
            <Badge tone="warn">{outsideTripWords(trip.plan)}</Badge>
          )}
          {day === dates?.first && arrivesAt && (
            <p className="text-muted text-sm">Arrive about {formatParisTime(arrivesAt)}</p>
          )}
          {day === dates?.last && leavesAt && (
            <p className="text-muted text-sm">Leave about {formatParisTime(leavesAt)}</p>
          )}
          {done.length + ahead.length === 0 && <p className="text-muted text-sm">Nothing booked</p>}
        </div>
        {canAdd && (
          <TapArea
            onPress={() => {
              addButton.current?.focus({ preventScroll: true });
              adding.open();
            }}
          />
        )}
      </div>
      <div className="pl-[60px]">
        {ownDone.length > 0 && (
          <div className="pt-2 pb-1">
            <DoneItems items={ownDone} isToday={isToday} startOpen={isToday} />
          </div>
        )}
        {listed.length > 0 && (
          <ul className="pt-2">
            {listed.map((item) => (
              <li key={item.id} className="border-line border-t first:border-t-0">
                {item.booking ? <BookingRow booking={item.booking} /> : <PlannedRow item={item} />}
              </li>
            ))}
          </ul>
        )}
        {canAdd && (
          <DayAddButtons day={day}>
            <AddButton ref={addButton} onPress={adding.open}>
              Add a booking or ride <span className="sr-only">on {formatDay(day)}</span>
            </AddButton>
          </DayAddButtons>
        )}
      </div>
      {adding.sheet}
    </li>
  );
}

function PlannedRow({ item }: { item: DayItem }) {
  return (
    <ItemRow item={item} className="flex items-center gap-4 py-2.5">
      <ItemPicture item={item} size={40} />
      <span className="min-w-0 flex-1">
        <span className="wrap-anywhere block font-semibold">{item.name}</span>{" "}
        <span className="block text-muted text-sm">Planned</span>
      </span>
      {item.at && <strong className="tabular-nums">{formatParisTime(item.at)}</strong>}
    </ItemRow>
  );
}
