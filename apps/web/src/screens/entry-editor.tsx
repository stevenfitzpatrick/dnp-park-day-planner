import { formatParisTime, parisTimeToInstantOrNull, toMs } from "@planner/planning-engine";
import { Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { currentMinute } from "../state/clock.ts";
import { type DayEntry, myDay } from "../state/my-day.ts";
import { Button } from "../ui/controls.tsx";
import { TimeField } from "../ui/date-and-number-fields.tsx";
import { removeFromDay } from "./day-adding.tsx";

export function EntryEditor({ entry, onDone }: { entry: DayEntry; onDone: () => void }) {
  const savedTime = entry.at ? formatParisTime(entry.at) : "";
  const [time, setTime] = useState(savedTime);
  const [error, setError] = useState<string>();
  const finish = (change: Partial<DayEntry>) => {
    myDay.save({ ...entry, ...change });
    onDone();
  };
  const saveTime = () => {
    const at = time ? parisTimeToInstantOrNull(entry.day, time) : null;
    if (time && !at) setError("The clocks change then. Pick another time.");
    else finish({ at });
  };
  const markDone = () => {
    const isPast = entry.at !== null && toMs(entry.at) <= currentMinute();
    finish({ status: "done", at: isPast ? entry.at : new Date(currentMinute()).toISOString() });
  };
  return (
    <div className="space-y-3">
      <TimeField
        label="Time"
        value={time}
        error={error}
        onChange={(next) => {
          setTime(next);
          setError(undefined);
        }}
      />
      <div className="flex flex-wrap gap-2">
        {entry.status === "planned" && (
          <Button variant={time === savedTime ? "primary" : "secondary"} onClick={markDone}>
            <Check aria-hidden="true" size={20} /> Done it
          </Button>
        )}
        {(time !== savedTime || entry.status === "done") && (
          <Button variant="primary" onClick={saveTime}>
            Save time
          </Button>
        )}
        <Button
          onClick={() => {
            onDone();
            removeFromDay(entry);
          }}
        >
          <Trash2 aria-hidden="true" size={18} /> Remove
        </Button>
      </div>
    </div>
  );
}
