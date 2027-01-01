import { formatDay, listDays } from "@planner/planning-engine";
import { useId } from "react";
import { parks } from "@/features/resort/components/day-cards.tsx";
import { parkTickets } from "@/features/resort/components/park-tickets.ts";
import { SelectField } from "@/shared/components/ui/select.tsx";
import { TicketList } from "@/shared/components/ui/toggle.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { useTrip } from "../state/trip-context.tsx";
import { isDayTrip, type Plan, parksPicked } from "../utils/trip.ts";

const ticketOptions = parks.flatMap(({ id, name }) => {
  const ticket = parkTickets.get(id);
  return ticket ? [{ id, name, icon: ticket.icon }] : [];
});

export function parkWords(plan: Plan): string | null {
  const [only, ...more] = parksPicked(plan);
  if (more.length > 0) return isDayTrip(plan) ? "Both parks, same day" : "Both parks";
  const park = parks.find(({ id }) => id === only);
  return park ? `${park.name} only` : null;
}

export function ParkTickets() {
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
        selected={parksPicked(trip.plan)}
        onChange={(parkIds) => dispatch({ type: "set-parks", parkIds })}
      />
      <p className="text-center font-semibold">{parkWords(trip.plan) ?? "Not decided yet"}</p>
    </div>
  );
}

const choosesParkByDay = (plan: Plan) => !isDayTrip(plan) && parksPicked(plan).length > 1;

export function ParkToday() {
  const { plan } = useTrip().trip;
  const today = useToday();
  const { dates } = plan;
  if (!dates || today < dates.first || today > dates.last || !choosesParkByDay(plan)) return null;
  return <ParkChoice label="Park today" day={today} />;
}

export function ParkForEachDay() {
  const { plan } = useTrip().trip;
  if (!plan.dates || !choosesParkByDay(plan)) return null;
  return (
    <fieldset>
      <legend className="font-medium">Park for each day</legend>
      {listDays(plan.dates.first, plan.dates.last).map((day) => (
        <ParkChoice key={day} label={formatDay(day)} day={day} />
      ))}
    </fieldset>
  );
}

function ParkChoice({ label, day }: { label: string; day: string }) {
  const { trip, snapshot, dispatch } = useTrip();
  return (
    <SelectField
      label={label}
      value={trip.plan.parkByDay[day] ?? ""}
      options={[{ id: "", name: "Either park" }, ...snapshot.parks]}
      onChange={(parkId) => dispatch({ type: "set-park", day, parkId: parkId || null })}
    />
  );
}
