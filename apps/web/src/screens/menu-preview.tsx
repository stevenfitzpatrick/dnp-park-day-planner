import { daysBetween, formatParisTime, parisDate } from "@planner/planning-engine";
import {
  CalendarDays,
  Castle,
  Drama,
  FerrisWheel,
  Flag,
  type LucideIcon,
  Ticket,
  Users,
} from "lucide-react";
import { useSyncExternalStore } from "react";
import { parkByFeedId } from "../data/ride-feed.ts";
import { parkBusyness } from "../state/busyness.ts";
import { useCurrentTime } from "../state/clock.ts";
import { describeHours, hoursOn, howSoon } from "../state/day-times.ts";
import { useLiveQueues } from "../state/live-queues.ts";
import { parkHours } from "../state/park-hours.ts";
import { nextPerformance, type PerformanceKind } from "../state/performances.ts";
import { shortestFirst } from "../state/queues.ts";
import { resortLive } from "../state/resort-live.ts";
import { useTrip } from "../state/trip-context.tsx";
import { LinkPreview } from "../ui/controls.tsx";
import { busynessWords } from "./park-busyness.tsx";

type Row = { id: string; icon: LucideIcon; title: string; detail: string };

const SHORTEST_QUEUES_SHOWN = 3;

export function MenuPreview() {
  return (
    <LinkPreview>
      {(to) => {
        if (to === "/app") return <NowPreview />;
        if (to === "/today") return <TodayPreview />;
        if (to === "/rides") return <RidesPreview />;
        return <TripPreview />;
      }}
    </LinkPreview>
  );
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <ul className="space-y-1">
      {rows.map(({ id, icon: Icon, title, detail }) => (
        <li key={id} className="flex items-center gap-3 p-[8px]">
          <span className="grid size-[40px] shrink-0 place-items-center rounded-xl bg-paper text-accent">
            <Icon aria-hidden="true" size={20} />
          </span>
          <span className="min-w-0">
            <strong className="block leading-tight">{title}</strong>
            <span className="text-muted text-sm">{detail}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function NowPreview() {
  const { queues } = useLiveQueues();
  return (
    <Rows
      rows={[...parkByFeedId.values()].map(({ id, name }) => {
        const { headline, detail } = busynessWords(parkBusyness(queues, id));
        return { id, icon: Castle, title: name, detail: `${headline}. ${detail}` };
      })}
    />
  );
}

const performanceRows: { kind: PerformanceKind; label: string; icon: LucideIcon }[] = [
  { kind: "show", label: "show", icon: Drama },
  { kind: "parade", label: "parade", icon: Flag },
];

function TodayPreview() {
  const hours = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const now = useCurrentTime();
  const parks = [...parkByFeedId.values()].map(({ id, name }): Row => {
    const schedule =
      hours.status === "known" ? hours.parks.find(({ park }) => park.id === id) : undefined;
    const today = schedule && hoursOn(schedule, parisDate(now));
    return {
      id,
      icon: Castle,
      title: name,
      detail: today
        ? `${formatParisTime(today.opensAt)} to ${formatParisTime(today.closesAt)}. ${describeHours(today, now)}`
        : hours.status === "checking"
          ? "Checking hours"
          : "Hours unknown",
    };
  });
  const performances = performanceRows.map(({ kind, label, icon }): Row => {
    const next = nextPerformance(live, kind, now);
    if (next.status === "known") {
      const { name, startsAt } = next.performance;
      return {
        id: kind,
        icon,
        title: `Next ${label} at ${formatParisTime(startsAt)}`,
        detail: `${name}, ${howSoon(startsAt, now)}`,
      };
    }
    const title = next.status === "none-left" ? `No more ${label}s today` : `Next ${label}`;
    const detail = { checking: "Checking times", unknown: "Times unknown", "none-left": "" };
    return { id: kind, icon, title, detail: detail[next.status] };
  });
  return <Rows rows={[...parks, ...performances]} />;
}

function RidesPreview() {
  const { queues } = useLiveQueues();
  if (queues.status !== "known")
    return (
      <p className="p-[8px]">
        {queues.status === "checking" ? "Checking the queues" : "Live queues aren't available"}
      </p>
    );
  const open = queues.rides
    .filter(({ waitMinutes }) => waitMinutes !== null)
    .toSorted(shortestFirst)
    .slice(0, SHORTEST_QUEUES_SHOWN);
  if (open.length === 0) return <p className="p-[8px]">No rides are open right now</p>;
  return (
    <>
      <p className="px-[8px] pt-[4px] font-bold text-title">Shortest queues now</p>
      <Rows
        rows={open.map(({ id, name, parkId, waitMinutes }) => ({
          id,
          icon: FerrisWheel,
          title: name,
          detail: [
            `${waitMinutes} min`,
            [...parkByFeedId.values()].find((park) => park.id === parkId)?.name,
          ]
            .filter(Boolean)
            .join(", "),
        }))}
      />
    </>
  );
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function TripPreview() {
  const { trip } = useTrip();
  const now = useCurrentTime();
  const { dates, party, bookings } = trip.plan;
  const days = dates && daysBetween(parisDate(now), dates.first);
  const arrival =
    trip.stage !== "own"
      ? { title: "Sample trip", detail: "Add your own dates to replace it" }
      : days === null
        ? { title: "No dates yet", detail: "Add them on the Trip page" }
        : days > 0
          ? { title: count(days, "day", "days"), detail: "Until you arrive" }
          : { title: days === 0 ? "You arrive today" : "Your trip", detail: "Dates are saved" };
  return (
    <Rows
      rows={[
        { id: "dates", icon: CalendarDays, ...arrival },
        {
          id: "party",
          icon: Users,
          title: count(party.length, "person", "people"),
          detail: "In your group",
        },
        {
          id: "bookings",
          icon: Ticket,
          title: count(bookings.length, "booking", "bookings"),
          detail: "On your trip",
        },
      ]}
    />
  );
}
