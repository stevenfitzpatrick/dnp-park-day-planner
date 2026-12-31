import {
  formatParisTime,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import { Drama, ExternalLink, Flag, type LucideIcon, Sparkles, Ticket } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useSearchParams } from "react-router";
import castle from "../assets/scene/castle.svg";
import goldBurst from "../assets/scene/firework-gold.svg";
import pinkBurst from "../assets/scene/firework-pink.svg";
import sparkle from "../assets/scene/sparkle-gold.svg";
import { officialShowPage } from "../data/show-pages.ts";
import { showVenue } from "../data/show-venues.ts";
import { type DayShow, evenGap, howSoon, showsOnDay } from "../state/day-times.ts";
import type { PerformanceKind } from "../state/performances.ts";
import { useWideScreen } from "../state/wide-screen.ts";
import { FoldArrow, FoldingRows, TicketChoice, ToggleChoice } from "../ui/controls.tsx";
import { FireworkIcon } from "../ui/firework-icon.ts";
import { formatDuration } from "../ui/format.ts";
import { Section, Stack } from "../ui/layout.tsx";
import { parkTickets } from "../ui/park-tickets.ts";
import { parks, useDay, useTodaysShows } from "./day-cards.tsx";

const looks = [
  { id: "1", name: "1 Clear list" },
  { id: "2", name: "2 Timetable" },
  { id: "3", name: "3 Big moments" },
  { id: "4", name: "4 Day at a glance" },
  { id: "5", name: "5 Tickets" },
] as const;
type Look = (typeof looks)[number]["id"];

const BOTH_PARKS = "both";
const STARTING_SOON_MINUTES = 60;
const HURRY_MINUTES = 10;
const EVENING_FROM = "18:00";

type Show = DayShow & { allTimes: Instant[] };
type ListProps = { shows: Show[]; now: Instant; parkShown: boolean; foldLater: boolean };

const kindLooks: Record<PerformanceKind, { icon: LucideIcon; disc: string }> = {
  show: { icon: Drama, disc: "bg-paper text-accent" },
  parade: { icon: Flag, disc: "parade-card" },
  fireworks: { icon: FireworkIcon, disc: "fireworks-card" },
};

export function ShowLooks() {
  const [params, setParams] = useSearchParams();
  const look = looks.find(({ id }) => id === params.get("shows"))?.id ?? "3";
  return (
    <Stack>
      <div className="rounded-3xl border-2 border-accent border-dashed p-[14px]">
        <ToggleChoice
          label="Try a look for Show times"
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
            <List
              key={`${look} ${parkId}`}
              shows={shows}
              now={now}
              parkShown={!park}
              foldLater={!isWide && !park}
            />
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

type ParkTicket = { name: string; icon: LucideIcon };

const ticketFor = (show: Show) =>
  parkTickets.get(parks.find(({ name }) => name === show.park)?.id ?? "");

const ParkMark = ({ ticket: { name, icon: Icon } }: { ticket: ParkTicket }) => (
  <>
    <Icon aria-hidden="true" size={15} className="mr-1 inline align-[-2px]" />
    <span className="sr-only">{name}, </span>
  </>
);

function Venue({ show, parkShown }: { show: Show; parkShown: boolean }) {
  const venue = showVenue(show.code);
  const ticket = ticketFor(show);
  return (
    <span className="block text-muted text-sm">
      {parkShown && venue && ticket && <ParkMark ticket={ticket} />}
      {venue ?? show.park ?? "Park unknown"}
    </span>
  );
}

function Starts({ show, now }: { show: Show; now: Instant }) {
  return (
    <span className="block whitespace-nowrap text-right tabular-nums">
      <span className="block font-bold text-xl leading-tight">{formatParisTime(show.next)}</span>{" "}
      <Countdown at={show.next} now={now} />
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
        <span className={`${timeTag} border-line bg-paper`}>
          every {formatDuration(gap)} until {formatParisTime(last)}
        </span>
      ) : (
        later.map((time) => (
          <span key={time} className={`${timeTag} border-line bg-paper`}>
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

function KindIcon({ kind }: { kind: PerformanceKind }) {
  const { icon: Icon, disc } = kindLooks[kind];
  return (
    <span className={`grid size-[44px] shrink-0 place-items-center rounded-full ${disc}`}>
      <Icon aria-hidden="true" size={22} />
    </span>
  );
}

function ShowRows({
  shows,
  now,
  parkShown,
  pictures = false,
}: Omit<ListProps, "foldLater"> & { pictures?: boolean }) {
  return (
    <FoldingRows
      label="Shows"
      level="h4"
      rowClass="border-line border-t first:border-t-0"
      headingClass="flex items-center gap-3 rounded-xl px-1 py-3"
      rows={shows.map((show) => ({
        id: showKey(show),
        heading: (
          <>
            {pictures && <KindIcon kind={show.kind} />}
            <span className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 @min-[38rem]:grid-cols-[1.1fr_1fr_6.5rem]">
              <span className="min-w-0">
                <span className="block font-bold text-[1.0625rem] leading-snug">
                  {shortName(show.name)}
                </span>{" "}
                <Venue show={show} parkShown={parkShown} />
              </span>{" "}
              <span className="@min-[38rem]:order-last">
                <Starts show={show} now={now} />
              </span>{" "}
              <span className="@max-[38rem]:col-span-full">
                <LaterToday show={show} />
              </span>
            </span>
            <FoldArrow />
          </>
        ),
        content: <Details show={show} now={now} />,
      }))}
    />
  );
}

function ClearList({ shows, now, parkShown, foldLater }: ListProps) {
  return (
    <PartsOfDay shows={shows} now={now} foldLater={foldLater}>
      {(part) => <ShowRows shows={part.shows} now={now} parkShown={parkShown} pictures />}
    </PartsOfDay>
  );
}

function Timetable({ shows, now, parkShown, foldLater }: ListProps) {
  return (
    <PartsOfDay shows={everyPerformance(shows)} now={now} foldLater={foldLater} unit="start time">
      {(part) => (
        <ul>
          {[...Map.groupBy(part.shows, ({ next }) => next)].map(([time, together]) => (
            <li
              key={time}
              className="grid grid-cols-[4.25rem_1fr] gap-x-3 border-line border-t px-1 first:border-t-0"
            >
              <p className="py-2.5 tabular-nums">
                <span className="block font-bold text-title text-xl leading-tight">
                  {formatParisTime(time)}
                </span>{" "}
                {part.id === "soon" && <Countdown at={time} now={now} />}
              </p>
              <FoldingRows
                label={`Shows at ${formatParisTime(time)}`}
                level="h4"
                className="@min-[38rem]:grid @min-[38rem]:grid-cols-2 @min-[38rem]:gap-x-8"
                rowClass="min-w-0"
                headingClass="flex items-center gap-3 rounded-xl py-2.5 pl-1"
                rows={together.map((show) => ({
                  id: showKey(show),
                  heading: (
                    <>
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block font-bold text-[1.0625rem] leading-snug">
                          {shortName(show.name)}
                        </span>{" "}
                        <Venue show={show} parkShown={parkShown} />{" "}
                        <span className="block pt-0.5">
                          <LaterToday show={show} />
                        </span>
                      </span>
                      <FoldArrow />
                    </>
                  ),
                  content: <Details show={show} now={now} />,
                }))}
              />
            </li>
          ))}
        </ul>
      )}
    </PartsOfDay>
  );
}

function everyPerformance(shows: Show[]): Show[] {
  return shows
    .flatMap((show) => {
      const times = [show.next, ...show.later];
      return evenGap(times)
        ? [show]
        : times.map((next, i) => ({ ...show, next, later: times.slice(i + 1) }));
    })
    .sort((a, b) => toMs(a.next) - toMs(b.next));
}

function BigMoments({ shows, now, parkShown, foldLater }: ListProps) {
  const [mainPark] = parks;
  const parades = shows.filter(({ kind }) => kind === "parade");
  const parade = parades.find(({ park }) => park === mainPark?.name) ?? parades[0];
  const big = shows.filter((show) => show === parade || show.kind === "fireworks");
  const others = shows.filter((show) => !big.includes(show));
  return (
    <>
      {big.length > 0 && (
        <ul className="grid gap-2 @min-[38rem]:auto-cols-fr @min-[38rem]:grid-flow-col @min-[38rem]:gap-3">
          {big.map((show) => (
            <li key={showKey(show)} className="flex">
              <BigMoment show={show} now={now} parkShown={parkShown} />
            </li>
          ))}
        </ul>
      )}
      <PartsOfDay shows={others} now={now} foldLater={foldLater}>
        {(part) => <ShowRows shows={part.shows} now={now} parkShown={parkShown} />}
      </PartsOfDay>
    </>
  );
}

function BigMoment({ show, now, parkShown }: { show: Show; now: Instant; parkShown: boolean }) {
  const isParade = show.kind === "parade";
  const Icon = kindLooks[show.kind].icon;
  const page = officialShowPage(show.code);
  const venue = showVenue(show.code) ?? show.park ?? "Park unknown";
  const name = shortName(show.name);
  const ticket = ticketFor(show);
  return (
    <div
      className={`relative isolate flex min-h-[104px] w-full flex-col justify-between gap-1.5 overflow-hidden rounded-[18px] px-4 py-3 desk:min-h-[136px] ${isParade ? "parade-card" : "fireworks-card"}`}
    >
      {isParade ? (
        <>
          <Art src={sparkle} className="right-[18px] bottom-[14px] w-[22px]" />
          <Art src={sparkle} className="right-[48px] bottom-[34px] w-[13px]" />
        </>
      ) : (
        <>
          <Art src={castle} className="right-[18px] -bottom-[16px] w-[84px]" />
          <Art src={goldBurst} className="top-[2px] right-[112px] w-[50px] @max-[20rem]:hidden" />
          <Art
            src={pinkBurst}
            className="right-[104px] bottom-[4px] w-[34px] @max-[20rem]:hidden"
          />
        </>
      )}
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1.5 font-bold text-sm">
          <Icon aria-hidden="true" size={16} />
          {isParade ? "Parade" : "Tonight's fireworks"}
        </p>
        <p className="absolute top-2.5 right-4 text-right tabular-nums">
          <span className="block font-bold text-2xl leading-tight">
            {formatParisTime(show.next)}
          </span>{" "}
          <span className="block font-semibold text-sm">{howSoon(show.next, now)}</span>
        </p>
      </div>
      <div className="max-w-[68%]">
        <p className="font-bold text-lg leading-snug">
          {page ? (
            <a
              href={page}
              className="inline-block min-h-[44px] content-center underline underline-offset-4"
            >
              {name}
              <span className="sr-only"> on the official site</span>
            </a>
          ) : (
            name
          )}
        </p>
        <p className="text-sm">
          {parkShown && ticket && <ParkMark ticket={ticket} />}
          {venue}
        </p>
        {show.later.length > 0 && (
          <p className="font-bold text-sm">Also at {show.later.map(formatParisTime).join(", ")}</p>
        )}
      </div>
    </div>
  );
}

const Art = ({ src, className }: { src: string; className: string }) => (
  <img src={src} alt="" className={`pointer-events-none absolute -z-10 ${className}`} />
);

const DAY_FROM_HOUR = 9;
const DAY_TO_HOUR = 23;
const markedHours = [10, 13, 16, 19, 22];
const placeOf = (hours: number) =>
  `${Math.min(100, Math.max(0, ((hours - DAY_FROM_HOUR) / (DAY_TO_HOUR - DAY_FROM_HOUR)) * 100))}%`;
const placeOfTime = (time: Instant) => {
  const [hours = 0, minutes = 0] = formatParisTime(time).split(":").map(Number);
  return placeOf(hours + minutes / 60);
};

function DayAtAGlance({ shows, now, parkShown }: ListProps) {
  return (
    <div>
      <div
        aria-hidden="true"
        className="mr-9 ml-3 h-6 text-muted text-xs tabular-nums @min-[38rem]:ml-[23.75rem]"
      >
        <div className="relative">
          {markedHours.map((hour) => (
            <span key={hour} className="absolute -translate-x-1/2" style={{ left: placeOf(hour) }}>
              {hour}:00
            </span>
          ))}
        </div>
      </div>
      <FoldingRows
        label="Shows"
        level="h3"
        rowClass="border-line border-t"
        headingClass="flex items-center gap-3 rounded-xl px-1 py-2.5"
        rows={shows.map((show) => ({
          id: showKey(show),
          heading: (
            <>
              <span className="grid min-w-0 flex-1 items-center gap-x-6 gap-y-2 @min-[38rem]:grid-cols-[22rem_1fr]">
                <span className="grid grid-cols-[1fr_auto] gap-x-3">
                  <span className="min-w-0">
                    <span className="block font-bold text-[1.0625rem] leading-snug">
                      {shortName(show.name)}
                    </span>{" "}
                    <Venue show={show} parkShown={parkShown} />
                  </span>{" "}
                  <Starts show={show} now={now} />
                </span>{" "}
                <span className="block space-y-2">
                  <DayLine show={show} now={now} />
                  <LaterToday show={show} />
                </span>
              </span>
              <FoldArrow />
            </>
          ),
          content: <Details show={show} now={now} />,
        }))}
      />
    </div>
  );
}

function DayLine({ show, now }: { show: Show; now: Instant }) {
  return (
    <span aria-hidden="true" className="relative mx-2 block h-[18px]">
      <span className="absolute inset-x-0 top-[8px] h-[3px] rounded-full bg-line" />
      <span
        className="absolute inset-y-[-2px] w-[2px] bg-warn"
        style={{ left: placeOfTime(now) }}
      />
      {show.allTimes.map((time) => (
        <span
          key={time}
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface ${
            time === show.next
              ? "z-1 size-[17px] bg-title"
              : toMs(time) <= toMs(now)
                ? "size-[9px] bg-field"
                : "size-[11px] bg-accent"
          }`}
          style={{ left: placeOfTime(time) }}
        />
      ))}
    </span>
  );
}

const stubs: Record<PerformanceKind, string> = {
  show: "show-stub",
  parade: "parade-card",
  fireworks: "fireworks-card",
};

function Tickets({ shows, now, parkShown, foldLater }: ListProps) {
  return (
    <PartsOfDay shows={shows} now={now} foldLater={foldLater}>
      {(part) => (
        <FoldingRows
          label="Shows"
          level="h4"
          className="grid items-start gap-2.5 pb-3 @min-[38rem]:grid-cols-2"
          rowClass="min-w-0 rounded-2xl bg-paper"
          headingClass="ticket-notches flex min-h-[96px] items-stretch rounded-2xl"
          rows={part.shows.map((show) => ({
            id: showKey(show),
            heading: (
              <>
                <span
                  className={`flex w-[104px] shrink-0 flex-col items-center justify-center rounded-l-2xl border-paper border-r-2 border-dashed text-center tabular-nums ${stubs[show.kind]}`}
                >
                  <span className="font-bold text-2xl leading-tight">
                    {formatParisTime(show.next)}
                  </span>{" "}
                  <span className="font-semibold text-sm">{howSoon(show.next, now)}</span>
                </span>{" "}
                <span className="flex min-w-0 flex-1 items-center gap-2 py-3 pr-3 pl-4">
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block font-bold text-[1.0625rem] leading-snug">
                      {shortName(show.name)}
                    </span>{" "}
                    <Venue show={show} parkShown={parkShown} /> <LaterToday show={show} />
                  </span>
                  <FoldArrow />
                </span>
              </>
            ),
            content: (
              <div className="px-3 pt-2">
                <Details show={show} now={now} />
              </div>
            ),
          }))}
        />
      )}
    </PartsOfDay>
  );
}

const lists: Record<Look, (props: ListProps) => ReactNode> = {
  "1": ClearList,
  "2": Timetable,
  "3": BigMoments,
  "4": DayAtAGlance,
  "5": Tickets,
};
