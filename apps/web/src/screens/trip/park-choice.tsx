import { formatDay, listDays } from "@planner/planning-engine";
import { useId } from "react";
import { useToday } from "../../state/clock.ts";
import { type Plan, parksPickedForDayTrip } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { SelectField, TicketList } from "../../ui/controls.tsx";
import { parkTickets } from "../../ui/park-tickets.ts";
import { parks } from "../day-cards.tsx";

const ticketOptions = parks.flatMap(({ id, name }) => {
  const ticket = parkTickets.get(id);
  return ticket ? [{ id, name, icon: ticket.icon }] : [];
});

export function dayTripParkWords(plan: Plan): string | null {
  const [only, ...more] = parksPickedForDayTrip(plan);
  if (more.length > 0) return "Both parks, same day";
  const park = parks.find(({ id }) => id === only);
  return park ? `${park.name} only` : null;
}

export function DayTripParks() {
  const { trip, dispatch } = useTrip();
  const hintId = useId();
  return (
    <div className="space-y-3">
      <p id={hintId} className="text-muted">
        Pick one, or both if your ticket covers them.
      </p>
      <TicketList
        label="Your parks"
        describedBy={hintId}
        options={ticketOptions}
        selected={parksPickedForDayTrip(trip.plan)}
        onChange={(parkIds) => dispatch({ type: "set-day-trip-parks", parkIds })}
      />
      <p className="text-center font-semibold">
        {dayTripParkWords(trip.plan) ?? "Not decided yet"}
      </p>
    </div>
  );
}

export function ParkToday() {
  const { dates } = useTrip().trip.plan;
  const today = useToday();
  if (!dates || today < dates.first || today > dates.last) return null;
  return <ParkChoice label="Park today" day={today} />;
}

export function ParkForEachDay() {
  const { dates, stay } = useTrip().trip.plan;
  if (!dates || stay.ticket !== "one-park") return null;
  return (
    <fieldset>
      <legend className="font-medium">Park for each day</legend>
      {listDays(dates.first, dates.last).map((day) => (
        <ParkChoice key={day} label={formatDay(day)} day={day} />
      ))}
    </fieldset>
  );
}

function ParkChoice({ label, day }: { label: string; day: string }) {
  const { trip, snapshot, dispatch } = useTrip();
  const { stay, parkByDay } = trip.plan;
  if (stay.ticket !== "one-park") return null;
  return (
    <SelectField
      label={label}
      value={parkByDay[day] ?? ""}
      options={[{ id: "", name: "Not decided" }, ...snapshot.parks]}
      onChange={(parkId) => dispatch({ type: "set-park", day, parkId: parkId || null })}
    />
  );
}
