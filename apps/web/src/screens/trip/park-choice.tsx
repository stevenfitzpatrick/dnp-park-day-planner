import { formatDay, listDays } from "@planner/planning-engine";
import { useToday } from "../../state/clock.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { SelectField } from "../../ui/controls.tsx";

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
