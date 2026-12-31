import { formatParisTime, type Instant, minutesBetween } from "@planner/planning-engine";
import { Drama, Flag, type LucideIcon, Utensils } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { useCurrentTime } from "../state/clock.ts";
import {
  nextPerformance,
  type Performance,
  type PerformanceKind,
  performancesLeftToday,
} from "../state/performances.ts";
import { resortLive } from "../state/resort-live.ts";
import { nextBookingToday } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { DetailsPopover } from "../ui/controls.tsx";
import { FireworkIcon } from "../ui/firework-icon.ts";
import { formatDuration } from "../ui/format.ts";
import { ShowName } from "../ui/show-name.tsx";

type Row = {
  id: string;
  name: ReactNode;
  startsAt: Instant;
  detail: string;
};

type Kind = { kind: PerformanceKind; label: string; icon: LucideIcon };

const fireworks: Kind = { kind: "fireworks", label: "Fireworks", icon: FireworkIcon };
const kinds: Kind[] = [
  { kind: "show", label: "Show", icon: Drama },
  { kind: "parade", label: "Parade", icon: Flag },
];

const LISTED_IN_POP_UP = 3;

const rowOf = ({ kind, code, name, park, startsAt }: Performance, label: string, now: Instant) => ({
  id: `${kind} ${code} ${startsAt}`,
  name: <ShowName code={code} name={name} />,
  startsAt,
  detail: [label, `in ${formatDuration(minutesBetween(now, startsAt))}`, park]
    .filter(Boolean)
    .join(", "),
});

const tagShape = (busy: boolean) =>
  `inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full ${busy ? "px-[8px]" : "px-[11px]"}`;

const emptyWords = {
  unknown: "Show times unknown",
  known: "No more shows or parades listed today",
};

export function ComingUp() {
  const { trip } = useTrip();
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const now = useCurrentTime();
  const booking = nextBookingToday(trip, now);

  const listed = kinds.map((kind) => ({ ...kind, next: nextPerformance(live, kind.kind, now) }));
  const daytime = listed
    .flatMap(({ next, ...kind }) =>
      next.status === "known" ? [{ ...kind, ...next.performance }] : [],
    )
    .sort((a, b) => minutesBetween(b.startsAt, a.startsAt));
  const upcoming =
    daytime.length > 0
      ? daytime
      : performancesLeftToday(live, "fireworks", now).map((performance) => ({
          ...fireworks,
          ...performance,
        }));
  const tags = daytime.length > 0 ? daytime : upcoming.slice(0, 1);
  const feed = listed.some(({ next }) => next.status === "unknown") ? "unknown" : live.status;
  const missing =
    feed === "checking"
      ? "Checking show times"
      : daytime.length === 0
        ? emptyWords[feed]
        : listed
            .filter(({ next }) => next.status === "none-left")
            .map(({ label }) => `No more ${label.toLowerCase()}s listed today`)
            .join(". ");

  const rows: Row[] = [
    ...upcoming.map((performance) => rowOf(performance, performance.label, now)),
    ...(booking
      ? [
          {
            id: "booking",
            name: booking.commitment.title,
            startsAt: booking.commitment.startsAt,
            detail: booking.leaveBy
              ? `Your booking, leave by ${formatParisTime(booking.leaveBy)}`
              : "Your booking, walking time unknown",
          },
        ]
      : []),
  ].sort((a, b) => minutesBetween(b.startsAt, a.startsAt));

  return (
    <div className="order-4 flex w-full flex-wrap items-center gap-1.5 pt-1 text-sm desk:order-none desk:w-auto desk:gap-1 desk:pt-0">
      {booking && (
        <Tag rows={rows} missing={missing} busy yours>
          <strong className="tabular-nums">
            {booking.leaveBy
              ? `Leave by ${formatParisTime(booking.leaveBy)}`
              : `Booking ${formatParisTime(booking.commitment.startsAt)}`}
          </strong>
        </Tag>
      )}
      {tags.map(({ kind, label, icon, startsAt }) => (
        <Tag
          key={kind}
          rows={performancesLeftToday(live, kind, now)
            .slice(0, LISTED_IN_POP_UP)
            .map((performance) => rowOf(performance, label, now))}
          missing={kind === "fireworks" ? missing : ""}
          busy={booking !== null}
          icon={icon}
        >
          <span>
            {label} <strong className="clock-face">{formatParisTime(startsAt)}</strong>
          </span>
        </Tag>
      ))}
      {feed === "checking" && <Placeholders busy={booking !== null} />}
      {feed !== "checking" && upcoming.length === 0 && !booking && (
        <p className="arrives flex min-h-[44px] items-center">{missing}</p>
      )}
    </div>
  );
}

function Placeholders({ busy }: { busy: boolean }) {
  return (
    <>
      <span className="sr-only">Checking show times</span>
      {kinds.map(({ kind, label, icon: Icon }) => (
        <span key={kind} aria-hidden="true" className={`${tagShape(busy)} bg-white/12`}>
          {!busy && <Icon size={18} className="invisible shrink-0" />}
          <span className="invisible">
            {label} <strong className="clock-face">00:00</strong>
          </span>
        </span>
      ))}
    </>
  );
}

function Tag({
  rows,
  missing,
  busy,
  yours = false,
  icon: Icon = Utensils,
  children,
}: {
  rows: Row[];
  missing: string;
  busy: boolean;
  yours?: boolean;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  const colours = yours
    ? "bg-sun text-on-sun focus-visible:outline-on-sun"
    : "bg-white/12 hover:bg-white/20 focus-visible:outline-sun";
  return (
    <DetailsPopover
      title="Coming up"
      triggerClass={`arrives press-on-fill ${tagShape(busy)} ${colours}`}
      trigger={
        <>
          {!busy && <Icon aria-hidden="true" size={18} className="shrink-0" />}
          {children}
        </>
      }
    >
      <ul className="space-y-3">
        {rows.map(({ id, name, startsAt, detail }) => (
          <li key={id} className="grid grid-cols-[3.75rem_1fr] items-baseline gap-x-2">
            <time dateTime={startsAt} className="font-bold text-xl tabular-nums">
              {formatParisTime(startsAt)}
            </time>
            <span className="wrap-anywhere min-w-0">
              <strong className="block">{name}</strong>
              <span className="text-muted text-sm">{detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {missing && <p className="mt-3 text-muted text-sm">{missing}.</p>}
    </DetailsPopover>
  );
}
