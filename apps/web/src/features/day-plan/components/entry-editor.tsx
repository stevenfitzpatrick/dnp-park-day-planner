import { formatParisTime, parisTimeToInstantOrNull } from "@planner/planning-engine";
import { Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button.tsx";
import { TimeField } from "@/shared/components/ui/time-field.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { type DayEntry, myDay } from "../state/my-day.ts";
import { removeFromDay, useTickingOff } from "./day-adding.tsx";

export function EntryEditor({ entry, onDone }: { entry: DayEntry; onDone: () => void }) {
  const savedTime = entry.at ? formatParisTime(entry.at) : "";
  const [time, setTime] = useState(savedTime);
  const [error, setError] = useState<string>();
  const { markDone } = useTickingOff();
  const today = useToday();
  const canBeDone = entry.day === today || (entry.day < today && entry.at !== null);
  const needsTime = entry.kind === "ride" && entry.status === "planned";
  const finish = (change: Partial<DayEntry>) => {
    myDay.save({ ...entry, ...change });
    onDone();
  };
  const saveTime = () => {
    const at = time ? parisTimeToInstantOrNull(entry.day, time) : null;
    if (time && !at) setError("The clocks change then. Pick another time.");
    else if (!at && needsTime) setError("Pick a time, or remove it.");
    else finish({ at });
  };
  const finishIt = () => {
    onDone();
    markDone(entry);
  };
  return (
    <div className="space-y-3">
      <TimeField
        optional
        label="Time"
        value={time}
        error={error}
        onChange={(next) => {
          setTime(next);
          setError(undefined);
        }}
      />
      <div className="flex flex-wrap gap-2">
        {entry.status === "planned" && canBeDone && (
          <Button variant={time === savedTime ? "primary" : "secondary"} onClick={finishIt}>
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
