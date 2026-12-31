import { formatParisTime, type Instant, minutesBetween } from "@planner/planning-engine";
import { Flag, Sparkles, Ticket } from "lucide-react";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { showFacts } from "../data/show-facts.ts";
import { officialShowPage } from "../data/show-pages.ts";
import {
  type DayShow,
  evenGap,
  howSoon,
  type PartOfDay,
  partsOfDay,
  showsOnDay,
} from "../state/day-times.ts";
import { askNothing } from "../state/live-store.ts";
import type { Performance, PerformanceKind } from "../state/performances.ts";
import { resortLive } from "../state/resort-live.ts";
import { showSchedules } from "../state/show-schedules.ts";
import { FoldingParts, TicketChoice } from "../ui/controls.tsx";
import { formatDuration } from "../ui/format.ts";
import { Section } from "../ui/layout.tsx";
import { parkTickets } from "../ui/park-tickets.ts";
import { InYourDay } from "./day-adding.tsx";
import { parks, useDay, useTodaysShows } from "./day-cards.tsx";

const BOTH_PARKS = "both";
const HURRY_MINUTES = 10;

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

export const shortName = (name: string) => name.replace(/ presented by .*$/, "");

function previewOf({ shows }: PartOfDay) {
  const names = shows
    .slice(0, 2)
    .map(({ name, next }) => `${shortName(name)} ${formatParisTime(next)}`);
  return `${names.join(", ")}${shows.length > 2 ? " and more" : ""}`;
}

function ShowRow({
  show,
  onceWords,
  countdown,
}: {
  show: DayShow;
  onceWords: string;
  countdown: ReactNode;
}) {
  const about = showFacts(show.code)?.about;
  return (
    <li className="grid grid-cols-[4.25rem_1fr_auto] items-start gap-x-2 gap-y-1.5 border-line border-t py-3 first:border-t-0 @min-[38rem]:grid-cols-[5.5rem_1.2fr_1fr_auto] @min-[38rem]:gap-x-3 @min-[38rem]:items-center">
      <div className="tabular-nums">
        <p className="font-bold text-xl leading-tight">{formatParisTime(show.next)}</p>
        {countdown}
      </div>
      <div className="min-w-0 space-y-0.5">
        <Name show={show} />
        {about && <p className="text-sm">{about}</p>}
        <Place show={show} />
      </div>
      <div className="@min-[38rem]:order-last">
        <InYourDay
          thing={{ kind: "show", placeId: show.code, name: shortName(show.name) }}
          when={{ startsAt: show.next }}
        />
      </div>
      <div className="@max-[38rem]:col-start-2">
        <LaterTimes show={show} onceWords={onceWords} />
      </div>
    </li>
  );
}

const kindNames: Record<PerformanceKind, string | null> = {
  show: null,
  parade: "Parade",
  fireworks: "Fireworks",
};

function Name({ show }: { show: DayShow }) {
  const page = officialShowPage(show.code);
  const kind = kindNames[show.kind];
  const name = shortName(show.name);
  return (
    <p className="font-bold text-[1.0625rem] leading-snug">
      {page ? (
        <a
          href={page}
          className="-my-2.5 inline-block min-h-[44px] py-2.5 underline decoration-1 decoration-current/40 underline-offset-4 hover:decoration-current"
        >
          {name}
          <span className="sr-only"> on the official site</span>
        </a>
      ) : (
        name
      )}
      {kind && (
        <>
          {" "}
          <span className="inline-block rounded-md bg-sun px-1.5 align-[1px] text-on-sun text-xs leading-5">
            {kind}
          </span>
        </>
      )}
    </p>
  );
}

const parkColours: ReadonlyMap<string, string> = new Map([
  ["disneyland-park", "text-title"],
  ["adventure-world", "text-accent"],
]);

function Place({ show }: { show: DayShow }) {
  const id = parks.find(({ name }) => name === show.park)?.id ?? "";
  const ticket = parkTickets.get(id);
  const venue = showFacts(show.code)?.venue;
  return (
    <p className="text-muted text-sm">
      <span className={`whitespace-nowrap font-bold ${parkColours.get(id) ?? ""}`}>
        {ticket && (
          <ticket.icon
            aria-hidden="true"
            className="mr-0.5 inline-block size-[16px] align-[-3px]"
          />
        )}
        {ticket?.name ?? "Park unknown"}
      </span>
      {venue && ` · ${venue}`}
      {show.durationMinutes !== null && (
        <>
          {" · "}
          <span className="whitespace-nowrap">lasts {formatDuration(show.durationMinutes)}</span>
        </>
      )}
    </p>
  );
}

function Countdown({ at, now }: { at: Instant; now: Instant }) {
  const hurry = minutesBetween(now, at) <= HURRY_MINUTES;
  return (
    <p className={`text-sm ${hurry ? "font-bold text-warn" : "text-muted"}`}>{howSoon(at, now)}</p>
  );
}

const timeTag =
  "rounded-lg border border-line bg-surface px-2 py-0.5 font-bold text-ink tabular-nums";

function LaterTimes({
  show: { next, later, hasStarted },
  onceWords,
}: {
  show: DayShow;
  onceWords: string;
}) {
  const last = later.at(-1);
  if (!last)
    return <p className="font-semibold text-sm">{hasStarted ? "Last one today" : onceWords}</p>;
  const gap = evenGap([next, ...later]);
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-muted text-sm">
      {gap ? "Then " : "Also at "}
      {gap ? (
        <span className={timeTag}>
          every {formatDuration(gap)} until {formatParisTime(last)}
        </span>
      ) : (
        later.map((time) => (
          <span key={time} className={timeTag}>
            {formatParisTime(time)}
          </span>
        ))
      )}
    </p>
  );
}
