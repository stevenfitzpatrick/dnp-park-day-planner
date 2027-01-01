import { formatParisTime, type Instant } from "@planner/planning-engine";
import { Flag, Sparkles, Ticket } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { parks, useDay, useTodaysShows } from "@/features/resort/components/day-cards.tsx";
import { parkTickets } from "@/features/resort/components/park-tickets.ts";
import { askNothing } from "@/services/live-store.ts";
import { type PartOfDay, partsOfDay, showsOnDay } from "@/services/themeparks/day-times.ts";
import type { Performance } from "@/services/themeparks/performances.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { FoldingParts } from "@/shared/components/ui/disclosure.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import { TicketChoice } from "@/shared/components/ui/toggle.tsx";
import { showSchedules } from "../hooks/show-schedules.ts";
import { shortName } from "../utils/short-name.ts";
import { ShowRow } from "./show-row.tsx";
import { Countdown } from "./show-time-labels.tsx";

const BOTH_PARKS = "both";

export function ShowTimes({ wide = false }: { wide?: boolean }) {
  const { label } = useDay();
  return (
    <Section title="Show times" icon={Flag} action={label}>
      <TodaysShows wide={wide} />
    </Section>
  );
}

export function ShowTimesOn({ day }: { day: string }) {
  const { now, today } = useDay();
  return day === today ? <TodaysShows wide={false} /> : <FutureShows day={day} now={now} />;
}

export function useShowsOn(day: string) {
  const { now, today } = useDay();
  const isToday = day === today;
  const live = useSyncExternalStore(
    isToday ? resortLive.subscribe : askNothing,
    resortLive.current,
  );
  const schedules = useSyncExternalStore(
    isToday ? askNothing : showSchedules.subscribe,
    showSchedules.current,
  );
  const feed = isToday ? live : schedules;
  const performances = feed.status === "known" ? (feed.performances ?? []) : [];
  return { status: feed.status, upcoming: showsOnDay(performances, day, now).upcoming };
}

function TodaysShows({ wide }: { wide: boolean }) {
  const { status, ...shows } = useTodaysShows();
  if (status === "checking") return <CheckingShows wide={wide} />;
  return (
    <Timetable
      {...shows}
      isToday
      wide={wide}
      none="Today's show times are not available right now."
    />
  );
}

function FutureShows({ day, now }: { day: string; now: Instant }) {
  const schedules = useSyncExternalStore(showSchedules.subscribe, showSchedules.current);
  if (schedules.status === "checking") return <CheckingShows />;
  if (schedules.status === "unknown")
    return <p className="text-muted">Show times are not available right now.</p>;
  const { performances, missingNames } = schedules;
  return (
    <>
      <Timetable
        performances={performances}
        day={day}
        now={now}
        none="No show times published for this day yet. Look again nearer the day."
        note="Planned times. More shows may be added, and times can change."
      />
      {missingNames.length > 0 && (
        <p className="mt-2 text-muted text-sm">Could not check: {missingNames.join(", ")}.</p>
      )}
    </>
  );
}

function CheckingShows({ wide = false }: { wide?: boolean }) {
  return (
    <p className={`${wide ? "min-h-[60rem]" : "min-h-[48rem]"} text-muted`}>Checking show times</p>
  );
}

function Timetable({
  performances,
  day,
  now,
  none,
  note,
  isToday = false,
  wide = false,
}: {
  performances: Performance[];
  day: string;
  now: Instant;
  none: string;
  note?: string;
  isToday?: boolean;
  wide?: boolean;
}) {
  const [parkId, setParkId] = useState(BOTH_PARKS);
  const park = parks.find(({ id }) => id === parkId);
  const all = showsOnDay(performances, day, now);
  if (all.upcoming.length === 0 && all.finished === 0) return <p className="text-muted">{none}</p>;
  const { upcoming, finished } = park
    ? showsOnDay(
        performances.filter((performance) => performance.park === park.name),
        day,
        now,
      )
    : all;
  const parts = partsOfDay(upcoming, isToday ? now : null);
  const [first] = parts;
  const open = wide || park || !first ? parts : [first];
  return (
    <div className="@container space-y-3">
      <TicketChoice
        label="Park"
        options={[
          { id: BOTH_PARKS, name: "Both parks", icon: Sparkles },
          ...parks.map(({ id, name }) => ({
            id,
            ...(parkTickets.get(id) ?? { name, icon: Ticket }),
          })),
        ]}
        value={parkId}
        onChange={setParkId}
      />
      {first ? (
        <FoldingParts
          key={`${parkId} ${first.id}`}
          label="Shows by time of day"
          startOpen={open.map(({ id }) => id)}
          parts={parts.map((part) => ({
            id: part.id,
            title: part.name,
            count: `${part.shows.length} ${part.shows.length === 1 ? "show" : "shows"}`,
            preview: previewOf(part),
            content: (
              <ul>
                {part.shows.map((show) => (
                  <ShowRow
                    key={`${show.code} ${show.name}`}
                    show={show}
                    onceWords={isToday ? "Only once today" : "Only once that day"}
                    countdown={part.id === "soon" && <Countdown at={show.next} now={now} />}
                  />
                ))}
              </ul>
            ),
          }))}
        />
      ) : (
        <p className="py-2 text-muted">
          {finished > 0 ? "Nothing more today." : "No show times listed for this park."}
        </p>
      )}
      {finished > 0 && (
        <p className="border-line border-t pt-3 text-muted text-sm">
          {finished} finished earlier today.
        </p>
      )}
      {note && <p className="text-muted text-sm">{note}</p>}
    </div>
  );
}

function previewOf({ shows }: PartOfDay) {
  const names = shows
    .slice(0, 2)
    .map(({ name, next }) => `${shortName(name)} ${formatParisTime(next)}`);
  return `${names.join(", ")}${shows.length > 2 ? " and more" : ""}`;
}
