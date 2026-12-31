import {
  formatParisTime,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { ExternalLink, Flag, Sparkles, Ticket } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useSearchParams } from "react-router";
import { officialShowPage } from "../data/show-pages.ts";
import { showVenue } from "../data/show-venues.ts";
import { type DayShow, evenGap, howSoon, showsOnDay } from "../state/day-times.ts";
import type { PerformanceKind } from "../state/performances.ts";
import { useWideScreen } from "../state/wide-screen.ts";
import { FoldArrow, FoldingRows, TicketChoice, ToggleChoice } from "../ui/controls.tsx";
import { formatDuration } from "../ui/format.ts";
import { Section, Stack } from "../ui/layout.tsx";
import { parkTickets } from "../ui/park-tickets.ts";
import { parks, useDay, useTodaysShows } from "./day-cards.tsx";

const looks = [
  { id: "a", name: "A Full width" },
  { id: "b", name: "B No arrows" },
  { id: "c", name: "C Departures board" },
  { id: "d", name: "D Park by park" },
  { id: "e", name: "E Time line" },
] as const;
type Look = (typeof looks)[number]["id"];

const BOTH_PARKS = "both";
const STARTING_SOON_MINUTES = 60;
const HURRY_MINUTES = 10;
const EVENING_FROM = "18:00";

type Show = DayShow & { allTimes: Instant[] };
type ListProps = { shows: Show[]; now: Instant; foldLater: boolean };

export function ShowLooks() {
  const [params, setParams] = useSearchParams();
  const look = looks.find(({ id }) => id === params.get("shows"))?.id ?? "a";
  return (
    <Stack>
      <div className="rounded-3xl border-2 border-accent border-dashed p-[14px]">
        <ToggleChoice
          label="Try a version of the timetable"
          showLabel
          options={looks}
          value={look}
          onChange={(id) => setParams({ shows: id }, { replace: true, preventScrollReset: true })}
        />
      </div>
      <ShowCard look={look} />
    </Stack>
  );
}

function ShowCard({ look }: { look: Look }) {
  const { label } = useDay();
  const { status, performances, day, now } = useTodaysShows();
  const [parkId, setParkId] = useState(BOTH_PARKS);
  const isWide = useWideScreen();
  const park = parks.find(({ id }) => id === parkId);
  const inPark = park ? performances.filter((p) => p.park === park.name) : performances;
  const { upcoming, finished } = showsOnDay(inPark, day, now);
  const shows = upcoming.map((show) => ({
    ...show,
    allTimes: inPark.flatMap(({ code, name, startsAt }) =>
      code === show.code && name === show.name && parisDate(startsAt) === day ? [startsAt] : [],
    ),
  }));
  const List = lists[look];
  return (
    <Section title="Show times" icon={Flag} action={label}>
      {status === "checking" ? (
        <p className="min-h-[46rem] text-muted">Checking show times</p>
      ) : performances.length === 0 ? (
        <p className="text-muted">Today's show times are not available right now.</p>
      ) : (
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
          {shows.length > 0 ? (
            <List key={`${look} ${parkId}`} shows={shows} now={now} foldLater={!isWide && !park} />
          ) : (
            <p className="py-2 text-muted">Nothing more today.</p>
          )}
          {finished > 0 && (
            <p className="border-line border-t pt-3 text-muted text-sm">
              {finished} finished earlier today.
            </p>
          )}
        </div>
      )}
    </Section>
  );
}

const showKey = ({ code, name }: DayShow) => `${code} ${name}`;
const shortName = (name: string) => name.replace(/ presented by .*$/, "");

const parkLooks: ReadonlyMap<string, string> = new Map([
  ["disneyland-park", "text-title"],
  ["adventure-world", "text-accent"],
]);
const kindNames: Record<PerformanceKind, string | null> = {
  show: null,
  parade: "Parade",
  fireworks: "Fireworks",
};

function Place({ show, onBoard = false }: { show: Show; onBoard?: boolean }) {
  const id = parks.find(({ name }) => name === show.park)?.id ?? "";
  const venue = showVenue(show.code);
  return (
    <span className="block text-sm">
      <span className={`font-bold ${onBoard ? "" : parkLooks.get(id)}`}>
        {parkTickets.get(id)?.name ?? "Park unknown"}
      </span>
      {venue && <span className={onBoard ? "" : "text-muted"}> · {venue}</span>}
    </span>
  );
}

function Name({ show, linked = false }: { show: Show; linked?: boolean }) {
  const page = linked ? officialShowPage(show.code) : null;
  const kind = kindNames[show.kind];
  const name = shortName(show.name);
  return (
    <span className="block font-bold text-[1.0625rem] leading-snug">
      {page ? (
        <a
          href={page}
          className="-my-2.5 inline-block py-2.5 underline decoration-1 decoration-current/40 underline-offset-4 hover:decoration-current"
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
          <span className="inline-block rounded-md bg-sun px-1.5 align-[1px] font-bold text-on-sun text-xs leading-5">
            {kind}
          </span>
        </>
      )}
    </span>
  );
}

function StartsAt({ show, now, countdown }: { show: Show; now: Instant; countdown: boolean }) {
  return (
    <span className="block tabular-nums">
      <span className="block font-bold text-xl leading-tight">{formatParisTime(show.next)}</span>{" "}
      {countdown && <Countdown at={show.next} now={now} />}
    </span>
  );
}

function Countdown({ at, now }: { at: Instant; now: Instant }) {
  const hurry = minutesBetween(now, at) <= HURRY_MINUTES;
  return (
    <span className={`block text-sm ${hurry ? "font-bold text-warn" : "text-muted"}`}>
      {howSoon(at, now)}
    </span>
  );
}

const timeTag = "rounded-lg border px-2 py-0.5 font-bold text-sm tabular-nums";

function LaterToday({ show }: { show: Show }) {
  const { next, later, allTimes } = show;
  const last = later.at(-1);
  if (!last)
    return (
      <span className="block font-semibold text-sm">
        {allTimes.length > 1 ? "Last one today" : "Only once today"}
      </span>
    );
  const gap = evenGap([next, ...later]);
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted text-sm">{gap ? "Then" : "Also at"}</span>
      {gap ? (
        <span className={`${timeTag} border-line bg-surface`}>
          every {formatDuration(gap)} until {formatParisTime(last)}
        </span>
      ) : (
        later.map((time) => (
          <span key={time} className={`${timeTag} border-line bg-surface`}>
            {formatParisTime(time)}
          </span>
        ))
      )}
    </span>
  );
}

function Details({ show, now }: { show: Show; now: Instant }) {
  const page = officialShowPage(show.code);
  return (
    <div className="px-1 pb-3">
      <p className="mb-1.5 font-semibold text-sm">All times today</p>
      <ul className="flex flex-wrap gap-1.5">
        {show.allTimes.map((time) => {
          const isOver = toMs(time) <= toMs(now);
          const tone = isOver
            ? "border-transparent font-normal text-muted line-through"
            : time === show.next
              ? "border-transparent bg-accent text-on-accent"
              : "border-line bg-paper";
          return (
            <li key={time} className={`${timeTag} ${tone}`}>
              {formatParisTime(time)}
              {isOver && <span className="sr-only"> started</span>}
              {time === show.next && <span className="sr-only"> next</span>}
            </li>
          );
        })}
      </ul>
      {page && (
        <a
          href={page}
          className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-accent underline underline-offset-4"
        >
          More on Disney's site
          <ExternalLink aria-hidden="true" size={15} />
        </a>
      )}
    </div>
  );
}

type Part = { id: string; name: string; shows: Show[] };

function partsOfDay(shows: Show[], now: Instant): Part[] {
  const partOf = ({ next }: Show) =>
    minutesBetween(now, next) <= STARTING_SOON_MINUTES
      ? "soon"
      : formatParisTime(next) < EVENING_FROM
        ? "later"
        : "evening";
  const byPart = Map.groupBy(shows, partOf);
  return [
    { id: "soon", name: "Starting within the hour", shows: byPart.get("soon") ?? [] },
    { id: "later", name: "Later today", shows: byPart.get("later") ?? [] },
    { id: "evening", name: "This evening", shows: byPart.get("evening") ?? [] },
  ].filter((part) => part.shows.length > 0);
}

const countOf = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;

function PartsOfDay({
  shows,
  now,
  foldLater,
  unit = "show",
  children,
}: Pick<ListProps, "shows" | "now" | "foldLater"> & {
  unit?: string;
  children: (part: Part) => ReactNode;
}) {
  const parts = partsOfDay(shows, now);
  const [first] = parts;
  return (
    <FoldingRows
      label="Shows by time of day"
      level="h3"
      startOpen={(foldLater && first ? [first] : parts).map(({ id }) => id)}
      rowClass="border-line border-t first:border-t-0"
      headingClass="flex min-h-[56px] items-center gap-3 rounded-xl px-1 py-2"
      rows={parts.map((part) => ({
        id: part.id,
        heading: (
          <>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-accent text-lg">{part.name}</span>{" "}
                <span className="whitespace-nowrap text-muted text-sm">
                  {countOf(part.shows.length, unit)}
                </span>
              </span>{" "}
              <span className="block text-muted text-sm group-data-open:hidden">
                {part.shows
                  .slice(0, 2)
                  .map(({ name, next }) => `${shortName(name)} ${formatParisTime(next)}`)
                  .join(", ")}
                {part.shows.length > 2 && " and more"}
              </span>
            </span>
            <FoldArrow />
          </>
        ),
        content: children(part),
      }))}
    />
  );
}

const soonOnly = (part: Part) => part.id === "soon";

const rowGrid =
  "grid min-w-0 flex-1 grid-cols-[4.5rem_1fr] items-start gap-x-3 gap-y-1.5 @min-[38rem]:grid-cols-[5.5rem_1.1fr_1fr] @min-[38rem]:items-center";

function RowCells({
  show,
  now,
  countdown,
  linked = false,
}: {
  show: Show;
  now: Instant;
  countdown: boolean;
  linked?: boolean;
}) {
  return (
    <>
      <StartsAt show={show} now={now} countdown={countdown} />{" "}
      <span className="min-w-0 space-y-0.5">
        <Name show={show} linked={linked} /> <Place show={show} />
      </span>{" "}
      <span className="@max-[38rem]:col-start-2">
        <LaterToday show={show} />
      </span>
    </>
  );
}

function FullWidth({ shows, now, foldLater }: ListProps) {
  return (
    <PartsOfDay shows={shows} now={now} foldLater={foldLater}>
      {(part) => (
        <FoldingRows
          label="Shows"
          level="h4"
          rowClass="border-line border-t first:border-t-0"
          headingClass="flex items-center gap-3 rounded-xl px-1 py-3 hover:bg-paper"
          rows={part.shows.map((show) => ({
            id: showKey(show),
            heading: (
              <>
                <span className={rowGrid}>
                  <RowCells show={show} now={now} countdown={soonOnly(part)} />
                </span>
                <FoldArrow />
              </>
            ),
            content: (
              <div className="pl-[5.25rem] @min-[38rem]:pl-[6.25rem]">
                <Details show={show} now={now} />
              </div>
            ),
          }))}
        />
      )}
    </PartsOfDay>
  );
}

function NoArrows({ shows, now, foldLater }: ListProps) {
  return (
    <PartsOfDay shows={shows} now={now} foldLater={foldLater}>
      {(part) => (
        <ul>
          {part.shows.map((show) => (
            <li
              key={showKey(show)}
              className={`${rowGrid} border-line border-t px-1 py-3 first:border-t-0`}
            >
              <RowCells show={show} now={now} countdown={soonOnly(part)} linked />
            </li>
          ))}
        </ul>
      )}
    </PartsOfDay>
  );
}

function everyStart(shows: Show[]): Show[] {
  return shows
    .flatMap((show) => {
      const times = [show.next, ...show.later];
      return evenGap(times)
        ? [show]
        : times.map((next, i) => ({ ...show, next, later: times.slice(i + 1) }));
    })
    .sort((a, b) => toMs(a.next) - toMs(b.next));
}

function laterInWords({ next, later }: Show) {
  const last = later.at(-1);
  if (!last) return "";
  const gap = evenGap([next, ...later]);
  return gap
    ? `every ${formatDuration(gap)} until ${formatParisTime(last)}`
    : later.map(formatParisTime).join(", ");
}

function DeparturesBoard({ shows, now, foldLater }: ListProps) {
  return (
    <PartsOfDay shows={everyStart(shows)} now={now} foldLater={foldLater} unit="start time">
      {(part) => (
        <ul className="fireworks-card mb-3 rounded-2xl px-4 py-1">
          {part.shows.map((show) => {
            const later = laterInWords(show);
            return (
              <li
                key={`${showKey(show)} ${show.next}`}
                className="grid grid-cols-[4.25rem_1fr] items-start gap-x-3 border-white/15 border-t py-2.5 first:border-t-0 @min-[38rem]:grid-cols-[4.5rem_1.2fr_1fr_6rem] @min-[38rem]:items-baseline"
              >
                <span className="row-span-3 font-bold text-2xl text-sun tabular-nums leading-tight @min-[38rem]:row-span-1">
                  {formatParisTime(show.next)}
                </span>{" "}
                <span>
                  <Name show={show} linked />
                  {later && <span className="block text-sm">Then {later}</span>}
                </span>{" "}
                <Place show={show} onBoard />{" "}
                <span className="font-bold text-sm text-sun @min-[38rem]:text-right">
                  {soonOnly(part) && howSoon(show.next, now)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </PartsOfDay>
  );
}

function ParkByPark({ shows, now, foldLater }: ListProps) {
  const columns = parks.flatMap(({ id, name }) => {
    const inPark = shows.filter(({ park }) => park === name);
    return inPark.length > 0 ? [{ id, name, shows: inPark }] : [];
  });
  const list = (inPark: Show[]) => (
    <ul>
      {inPark.map((show) => (
        <li
          key={showKey(show)}
          className="grid grid-cols-[4.5rem_1fr] items-start gap-x-3 border-line border-t px-1 py-3 first:border-t-0"
        >
          <StartsAt
            show={show}
            now={now}
            countdown={minutesBetween(now, show.next) <= STARTING_SOON_MINUTES}
          />{" "}
          <span className="min-w-0 space-y-1">
            <Name show={show} linked /> <Place show={show} /> <LaterToday show={show} />
          </span>
        </li>
      ))}
    </ul>
  );
  if (foldLater)
    return (
      <FoldingRows
        label="Shows by park"
        level="h3"
        startOpen={columns.map(({ id }) => id)}
        rowClass="border-line border-t first:border-t-0"
        headingClass="flex min-h-[56px] items-center gap-3 rounded-xl px-1 py-2"
        rows={columns.map((column) => ({
          id: column.id,
          heading: (
            <>
              <ParkHeading {...column} />
              <FoldArrow />
            </>
          ),
          content: list(column.shows),
        }))}
      />
    );
  return (
    <div className="grid items-start gap-x-10 gap-y-4 @min-[38rem]:auto-cols-fr @min-[38rem]:grid-flow-col">
      {columns.map((column) => (
        <div key={column.id}>
          <h3 className="flex min-h-[52px] items-center border-line border-b px-1">
            <ParkHeading {...column} />
          </h3>
          {list(column.shows)}
        </div>
      ))}
    </div>
  );
}

const ParkHeading = ({ id, name, shows }: { id: string; name: string; shows: Show[] }) => (
  <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
    <span className={`font-bold text-lg ${parkLooks.get(id)}`}>{name}</span>{" "}
    <span className="whitespace-nowrap text-muted text-sm">{countOf(shows.length, "show")}</span>
  </span>
);

const railDots: ReadonlyMap<string | null, string> = new Map(
  parks.map(({ id, name }) => [name, id === "disneyland-park" ? "bg-title" : "bg-accent"]),
);

function TimeLine({ shows, now, foldLater }: ListProps) {
  return (
    <PartsOfDay shows={shows} now={now} foldLater={foldLater}>
      {(part) => (
        <ul className="pb-2">
          {[...Map.groupBy(part.shows, ({ next }) => next)].map(([time, together]) => (
            <li key={time} className="group/stop grid grid-cols-[4.25rem_1rem_1fr] gap-x-2 px-1">
              <span className="block pt-3 tabular-nums">
                <span className="block font-bold text-xl leading-tight">
                  {formatParisTime(time)}
                </span>{" "}
                {soonOnly(part) && <Countdown at={time} now={now} />}
              </span>{" "}
              <span aria-hidden="true" className="relative">
                <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-line group-first/stop:top-[24px] group-last/stop:bottom-auto group-last/stop:h-[24px]" />
                <span
                  className={`absolute top-[17px] left-1/2 size-[15px] -translate-x-1/2 rounded-full ring-3 ring-surface ${railDots.get(together[0]?.park ?? null) ?? "bg-field"}`}
                />
              </span>
              <ul className="min-w-0 space-y-2 py-1.5">
                {together.map((show) => (
                  <li
                    key={showKey(show)}
                    className="grid gap-x-6 gap-y-1.5 rounded-2xl bg-paper px-4 py-2.5 @min-[38rem]:grid-cols-[1.1fr_1fr] @min-[38rem]:items-center"
                  >
                    <span className="min-w-0 space-y-0.5">
                      <Name show={show} linked /> <Place show={show} />
                    </span>{" "}
                    <LaterToday show={show} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </PartsOfDay>
  );
}

const lists: Record<Look, (props: ListProps) => ReactNode> = {
  a: FullWidth,
  b: NoArrows,
  c: DeparturesBoard,
  d: ParkByPark,
  e: TimeLine,
};
