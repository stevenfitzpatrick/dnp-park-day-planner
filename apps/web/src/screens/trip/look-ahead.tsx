import { formatDay, listDays } from "@planner/planning-engine";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { useToday } from "../../state/clock.ts";
import type { TripDates } from "../../state/trip.ts";
import { SelectField } from "../../ui/controls.tsx";
import { Section, Stack } from "../../ui/layout.tsx";
import { ParkTimes } from "../day-cards.tsx";
import { Restaurants } from "../restaurants-card.tsx";
import { ShowTimes } from "../show-times.tsx";
import { ParkChoice } from "./park-choice.tsx";

export function LookAhead({ dates }: { dates: TripDates }) {
  const today = useToday();
  const [picked, setPicked] = useState<string>();
  const days = listDays(dates.first, dates.last).filter((day) => day >= today);
  const day = days.find((listed) => listed === picked) ?? days[0];
  if (!day) return null;
  return (
    <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
      <Stack>
        <Section title="Look ahead" icon={CalendarDays}>
          <p className="text-muted">Park, restaurant and show times for each day of your trip.</p>
          {days.length > 1 && (
            <SelectField
              label="Day of your trip"
              value={day}
              options={days.map((id) => ({ id, name: formatDay(id) }))}
              onChange={setPicked}
            />
          )}
          <ParkChoice label="Park that day" day={day} />
        </Section>
        <ParkTimes day={day} />
        <Restaurants day={day} />
      </Stack>
      <ShowTimes day={day} />
    </div>
  );
}
