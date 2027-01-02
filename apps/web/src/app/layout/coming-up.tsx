import { formatParisTime, type Instant, minutesBetween } from "@planner/planning-engine";
import { Flag, type LucideIcon } from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";
import { ShowIcon } from "@/features/entertainment/components/show-icon.ts";
import { ShowName } from "@/features/entertainment/components/show-name.tsx";
import { FireworkIcon } from "@/features/resort/components/firework-icon.ts";
import {
  nextPerformance,
  type Performance,
  type PerformanceKind,
  performancesLeftToday,
} from "@/services/themeparks/performances.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { DetailsPopover } from "@/shared/components/ui/popover.tsx";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { formatDuration } from "@/shared/utils/format.ts";

type Row = {
  id: string;
  name: ReactNode;
  startsAt: Instant;
  detail: string;
};

type Kind = { kind: PerformanceKind; label: string; icon: LucideIcon };

const fireworks: Kind = { kind: "fireworks", label: "Fireworks", icon: FireworkIcon };
const kinds: Kind[] = [
  { kind: "show", label: "Show", icon: ShowIcon },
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

const tagShape =
  "inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-[11px] beside-panel:px-2";

const emptyWords = {
  unknown: "Show times unknown",
  known: "No more shows or parades listed today",
};

export function ComingUp() {
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const now = useCurrentTime();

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

  return (
    <div className="order-4 flex w-full flex-wrap items-center gap-1.5 pt-1 text-sm desk:order-none desk:w-auto desk:gap-1 desk:pt-0 beside-panel-tight:hidden">
      {tags.map(({ kind, label, icon, startsAt }) => (
        <Tag
          key={kind}
          rows={performancesLeftToday(live, kind, now)
            .slice(0, LISTED_IN_POP_UP)
            .map((performance) => rowOf(performance, label, now))}
          missing={kind === "fireworks" ? missing : ""}
          icon={icon}
        >
          <span>
            {label} <strong className="clock-face">{formatParisTime(startsAt)}</strong>
          </span>
        </Tag>
      ))}
      {feed === "checking" && <Placeholders />}
      {feed !== "checking" && upcoming.length === 0 && (
        <p className="arrives flex min-h-[44px] items-center">{missing}</p>
      )}
    </div>
  );
}

function Placeholders() {
  return (
    <>
      <span className="sr-only">Checking show times</span>
      {kinds.map(({ kind, label, icon: Icon }) => (
        <span key={kind} aria-hidden="true" className={`${tagShape} bg-white/12`}>
          <Icon size={18} className="invisible shrink-0" />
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
  icon: Icon,
  children,
}: {
  rows: Row[];
  missing: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <DetailsPopover
      title="Coming up"
      triggerClass={`arrives press-on-fill ${tagShape} bg-white/12 hover:bg-white/20 focus-visible:outline-sun`}
      trigger={
        <>
          <Icon aria-hidden="true" size={18} className="shrink-0" />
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
