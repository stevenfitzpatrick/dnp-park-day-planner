import { formatDay, listDays } from "@planner/planning-engine";
import { useTrip } from "../../state/trip-context.tsx";
import { SelectField } from "../../ui/controls.tsx";

export function DayPicker() {
  const { trip, snapshot, dispatch } = useTrip();
  const { dates, stay, parkByDay } = trip.plan;
  if (!dates) return null;
  const days = listDays(dates.first, dates.last);
  return (
    <>
      {days.length > 1 && (
        <SelectField
          label="Day to plan"
          value={trip.day}
          options={days.map((day) => ({ id: day, name: formatDay(day) }))}
          onChange={(day) => dispatch({ type: "set-day", day })}
        />
      )}
      {stay.ticket === "one-park" && (
        <SelectField
          label="Park that day"
          value={parkByDay[trip.day] ?? ""}
          options={[{ id: "", name: "Not decided" }, ...snapshot.parks]}
          onChange={(parkId) =>
            dispatch({ type: "set-park", day: trip.day, parkId: parkId || null })
          }
        />
      )}
    </>
  );
}
