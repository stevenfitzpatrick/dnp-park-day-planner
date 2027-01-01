import { formatParisTime, parisTimeToInstantOrNull } from "@planner/planning-engine";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button.tsx";
import { TimeField } from "@/shared/components/ui/time-field.tsx";
import { currentMinute, useToday } from "@/shared/hooks/clock.ts";
import { focusOnMount } from "@/shared/utils/focus.ts";
import type { When } from "../state/my-day.ts";
import { type Asked, useAddToDay } from "./day-adding.tsx";

function firstTime(when: When): string {
  if (when !== "now" && "startsAt" in when) return when.startsAt;
  if (when !== "now" && when.opensAt) return when.opensAt;
  return new Date(currentMinute()).toISOString();
}

export function TimeChoice({ thing, when, onAdded, takesFocus }: Asked & { takesFocus: boolean }) {
  const today = useToday();
  const addToDay = useAddToDay();
  const [time, setTime] = useState(() => formatParisTime(firstTime(when)));
  const [error, setError] = useState<string>();
  const add = () => {
    const startsAt = time ? parisTimeToInstantOrNull(today, time) : null;
    if (time && !startsAt) {
      setError("The clocks change then. Pick another time.");
      return;
    }
    onAdded();
    addToDay(thing, startsAt ? { startsAt } : { someTimeOn: today });
  };
  return (
    <div className="space-y-3">
      <h3 ref={takesFocus ? focusOnMount : undefined} tabIndex={-1} className="font-semibold">
        What time today?
      </h3>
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
      <p className="text-muted text-sm">A time that has passed goes in as done.</p>
      <div className="grid">
        <Button variant="primary" onClick={add}>
          Add it
        </Button>
      </div>
    </div>
  );
}
