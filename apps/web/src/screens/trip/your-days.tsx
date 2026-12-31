import { formatDay, formatParisTime, listDays, parisDate } from "@planner/planning-engine";
import { Drama, type LucideIcon, Sparkles, Ticket, Users, UtensilsCrossed } from "lucide-react";
import { useToday } from "../../state/clock.ts";
import type { DayItem } from "../../state/day-plan.ts";
import type { Booking } from "../../state/trip.ts";
import { bookingPartySize } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { Badge } from "../../ui/layout.tsx";
import { DoneItems, ItemPicture, ItemRow, useDayPlan } from "../day-items.tsx";
import { AddToDay } from "./add-to-day.tsx";
import { BookingsEditor } from "./bookings-editor.tsx";
import { DayParkHours, DayShowsAndRestaurants } from "./day-outlook.tsx";
import { DoneButton, EditablePart } from "./editable-part.tsx";
import { ParkForEachDay } from "./park-choice.tsx";

const kindIcons: Record<Booking["kind"], LucideIcon> = {
  meal: UtensilsCrossed,
  "character-meal": UtensilsCrossed,
  show: Drama,
  fireworks: Sparkles,
  "character-meet": Users,
  "premier-access": Ticket,
};

export function YourDays() {
  return (
    <section className="min-w-0 rounded-3xl border border-line bg-surface p-card">
      <EditablePart
        part="bookings"
        name="Bookings"
        Heading="h2"
        title="Your days"
        form={(done) => (
          <BookingsEditor>
            <ParkForEachDay />
            <DoneButton onPress={done} />
          </BookingsEditor>
        )}
      >
        <DayList />
      </EditablePart>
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
    <ol className="-mr-[44px] pt-2">
      {days.map((day) => (
        <TripDay key={day} day={day} isInTrip={tripDays.includes(day)} />
      ))}
    </ol>
  );
}

function TripDay({ day, isInTrip }: { day: string; isInTrip: boolean }) {
  const { trip } = useTrip();
  const { dates, arrivesAt, leavesAt } = trip.plan;
  const { done, ahead, isToday } = useDayPlan(day);
  const today = useToday();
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
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold">{formatDay(day)}</h3>
            {isInTrip && day >= today && (
              <div className="-my-[10px] -mr-2 flex">
                <AddToDay day={day} />
              </div>
            )}
          </div>
          {isInTrip ? (
            <DayParkHours day={day} />
          ) : (
            <Badge tone="warn">Outside your trip dates</Badge>
          )}
          {day === dates?.first && arrivesAt && (
            <p className="text-muted text-sm">Arrive about {formatParisTime(arrivesAt)}</p>
          )}
          {day === dates?.last && leavesAt && (
            <p className="text-muted text-sm">Leave about {formatParisTime(leavesAt)}</p>
          )}
          {done.length + ahead.length === 0 && <p className="text-muted text-sm">Nothing booked</p>}
        </div>
      </div>
      <div className="pl-[60px]">
        {done.length > 0 && (
          <div className="pt-2 pb-1">
            <DoneItems items={done} isToday={isToday} startOpen={isToday} />
          </div>
        )}
        {ahead.length > 0 && (
          <ul>
            {ahead.map((item) => (
              <li key={item.id} className="border-line border-t first:border-t-0">
                {item.booking ? <BookingRow booking={item.booking} /> : <PlannedRow item={item} />}
              </li>
            ))}
          </ul>
        )}
        {isInTrip && <DayShowsAndRestaurants day={day} />}
      </div>
    </li>
  );
}

function BookingRow({ booking }: { booking: Booking }) {
  const { trip, snapshot } = useTrip();
  const Icon = kindIcons[booking.kind];
  const area = snapshot.areas.find(({ id }) => id === booking.areaId)?.name;
  const partySize = bookingPartySize(trip.plan, booking);
  const people = partySize === null ? null : `for ${partySize}`;
  return (
    <div className="flex items-center gap-4 py-2.5">
      <span className="grid size-[40px] shrink-0 place-items-center rounded-full bg-paper text-accent">
        <Icon aria-hidden="true" size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
        <div className="min-w-0 flex-1 basis-24">
          <p className="wrap-anywhere font-semibold first-letter:uppercase">{booking.title}</p>
          <p className="text-muted text-sm">{[area, people].filter(Boolean).join(", ")}</p>
        </div>
        <strong className="tabular-nums">{formatParisTime(booking.startsAt)}</strong>
      </div>
    </div>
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
