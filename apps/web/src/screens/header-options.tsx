import {
  addMinutes,
  formatParisTime,
  type Instant,
  minutesBetween,
} from "@planner/planning-engine";
import { ChevronDown, Drama, Flag, type LucideIcon, Utensils } from "lucide-react";
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { useCurrentTime } from "../state/clock.ts";
import { nextPerformance, type Performances, resortPerformances } from "../state/performances.ts";
import { DetailsPopover, Segments, SwitchField } from "../ui/controls.tsx";
import { formatDuration } from "../ui/format.ts";

const previewSchema = z.object({
  option: z.enum(["now", "1", "2", "3", "4", "5"]),
  booking: z.boolean(),
});
export type HeaderPreview = z.infer<typeof previewSchema>;

const KEY = "park-day-planner:header-preview";
const FIRST: HeaderPreview = { option: "now", booking: false };

export function loadHeaderPreview(): HeaderPreview {
  try {
    const saved = previewSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return saved.success ? saved.data : FIRST;
  } catch {
    return FIRST;
  }
}

export function saveHeaderPreview(preview: HeaderPreview): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(preview));
  } catch {
    return;
  }
}

type Item = {
  kind: "Show" | "Parade" | "Dinner";
  icon: LucideIcon;
  name: string;
  startsAt: Instant;
  minutes: number;
  detail: string;
  leaveBy?: Instant;
};

function upcoming(live: Performances, now: Instant): Item[] {
  return (["show", "parade"] as const)
    .flatMap((kind): Item[] => {
      const next = nextPerformance(live, kind, now);
      if (next.status !== "known") return [];
      const { name, startsAt, park } = next.performance;
      return [
        {
          kind: kind === "show" ? "Show" : "Parade",
          icon: kind === "show" ? Drama : Flag,
          name,
          startsAt,
          minutes: next.startsInMinutes,
          detail: park ?? "Park unknown",
        },
      ];
    })
    .sort((a, b) => a.minutes - b.minutes);
}

function exampleBooking(now: Instant): Item {
  const startsAt = addMinutes(now, 90 - (Number(formatParisTime(now).slice(3)) % 15));
  return {
    kind: "Dinner",
    icon: Utensils,
    name: "Dinner (example)",
    startsAt,
    minutes: minutesBetween(now, startsAt),
    detail: "Example booking",
    leaveBy: addMinutes(startsAt, -20),
  };
}

const emptyWords = {
  checking: "Checking show times",
  unknown: "Show times unknown",
  known: "No more shows or parades listed today",
};

export function HeaderOption({ preview }: { preview: HeaderPreview }) {
  const live = useSyncExternalStore(resortPerformances.subscribe, resortPerformances.current);
  const now = useCurrentTime();
  const performances = upcoming(live, now);
  const booking = preview.booking ? exampleBooking(now) : undefined;
  if (performances.length === 0 && !booking)
    return <p className="py-2 text-sm">{emptyWords[live.status]}</p>;
  const items = [...performances, ...(booking ? [booking] : [])].sort(
    (a, b) => a.minutes - b.minutes,
  );
  switch (preview.option) {
    case "1":
      return <Tags performances={performances} booking={booking} items={items} />;
    case "2":
      return <Cards performances={performances} booking={booking} />;
    case "3":
      return <OneThing items={items} booking={booking} />;
    case "4":
      return <Timeline items={items} />;
    case "5":
      return <Timetable items={items} />;
    case "now":
      return null;
  }
}

type Parts = { performances: Item[]; booking: Item | undefined };

const night = "bg-white/12 hover:bg-white/20 focus-visible:outline-sun";
const sunny = "bg-sun text-on-sun focus-visible:outline-white";

function Tags({ performances, booking, items }: Parts & { items: Item[] }) {
  const tag = `inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-[11px] text-sm ${booking ? "desk:px-[8px]" : ""}`;
  const icon = `shrink-0 ${booking ? "hidden" : ""}`;
  return (
    <div className="flex flex-wrap gap-1.5 desk:gap-1">
      {booking?.leaveBy && (
        <DetailsPopover
          title="Coming up"
          triggerClass={`${tag} ${sunny}`}
          trigger={
            <>
              <Utensils aria-hidden="true" size={18} className={icon} />
              <strong>Leave by {formatParisTime(booking.leaveBy)}</strong>
            </>
          }
        >
          <Details items={items} />
        </DetailsPopover>
      )}
      {performances.map(({ kind, icon: Icon, startsAt }) => (
        <DetailsPopover
          key={kind}
          title="Coming up"
          triggerClass={`${tag} ${night}`}
          trigger={
            <>
              <Icon aria-hidden="true" size={18} className={icon} />
              <span>
                {kind} <strong className="tabular-nums">{formatParisTime(startsAt)}</strong>
              </span>
            </>
          }
        >
          <Details items={items} />
        </DetailsPopover>
      ))}
    </div>
  );
}

function Details({ items }: { items: Item[] }) {
  return (
    <ul className="space-y-3">
      {items.map(({ kind, name, startsAt, minutes, detail, leaveBy }) => (
        <li key={kind} className="grid grid-cols-[3.75rem_1fr] items-baseline">
          <span className="font-bold text-xl tabular-nums">{formatParisTime(startsAt)}</span>
          <span>
            <strong className="block">{name}</strong>
            <span className="text-muted text-sm">
              {kind}, in {formatDuration(minutes)},{" "}
              {leaveBy ? `leave by ${formatParisTime(leaveBy)}` : detail}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Cards({ performances, booking }: Parts) {
  return (
    <div className="grid max-w-[560px] grid-cols-2 max-[360px]:grid-cols-1 gap-2.5 pt-3 text-sm">
      {booking?.leaveBy && (
        <p className="col-span-full flex items-center gap-2.5 rounded-2xl bg-sun px-3.5 py-2.5 text-base text-on-sun">
          <Utensils aria-hidden="true" size={20} className="shrink-0" />
          <span>
            <strong>Leave by {formatParisTime(booking.leaveBy)}</strong> for dinner at{" "}
            {formatParisTime(booking.startsAt)}
          </span>
        </p>
      )}
      {performances.map(({ kind, icon: Icon, name, startsAt, minutes, detail }) => (
        <div
          key={kind}
          className="rounded-2xl border border-white/20 bg-[#1c1650]/75 px-3.5 py-2.5"
        >
          <p className="flex items-center gap-1.5">
            <Icon aria-hidden="true" size={18} /> Next {kind.toLowerCase()}
          </p>
          <p className="font-bold text-[1.7rem] leading-tight">{formatDuration(minutes)}</p>
          <strong className="block">{name}</strong>
          <p>
            {formatParisTime(startsAt)}, {detail}
          </p>
        </div>
      ))}
    </div>
  );
}

function OneThing({ items, booking }: { items: Item[]; booking: Item | undefined }) {
  const first = booking ?? items[0];
  if (!first) return null;
  const { icon: Icon, kind, name, minutes, leaveBy } = first;
  const more = items.length - 1;
  return (
    <DetailsPopover
      title="Coming up"
      triggerClass={`flex min-h-[48px] w-full items-center gap-2 rounded-full px-4 text-left desk:min-h-[44px] desk:w-auto desk:px-3 desk:text-sm ${leaveBy ? sunny : night}`}
      trigger={
        <>
          <Icon aria-hidden="true" size={20} className="shrink-0" />
          {leaveBy ? (
            <strong>Leave by {formatParisTime(leaveBy)}</strong>
          ) : (
            <span>
              <strong className="desk:hidden">{name}</strong>
              <strong className="hidden desk:inline">Next {kind.toLowerCase()}</strong> in{" "}
              {formatDuration(minutes)}
            </span>
          )}
          <span className="ml-auto flex items-center gap-1 whitespace-nowrap text-sm">
            {more > 0 && `${more} more`}
            <ChevronDown aria-hidden="true" size={18} />
          </span>
        </>
      }
    >
      <Details items={items} />
    </DetailsPopover>
  );
}

function Timeline({ items }: { items: Item[] }) {
  return (
    <ol className="grid auto-cols-fr grid-flow-col text-sm">
      {items.map(({ kind, name, startsAt, minutes, leaveBy }) => (
        <li
          key={kind}
          className="relative min-w-0 pt-5 pr-2 before:absolute before:top-[6px] before:right-0 before:left-0 before:h-[2px] before:bg-white/35 after:absolute after:top-[1px] after:left-0 after:size-[12px] after:rounded-full after:bg-sun"
        >
          <span className="block font-bold text-lg tabular-nums leading-tight">
            {formatParisTime(startsAt)}
          </span>
          <strong className="wrap-anywhere block leading-tight">{name}</strong>
          <span className={leaveBy ? "font-bold text-sun" : ""}>
            {leaveBy
              ? `Leave by ${formatParisTime(leaveBy)}`
              : `${kind}, in ${formatDuration(minutes)}`}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Timetable({ items }: { items: Item[] }) {
  return (
    <ul className="grid gap-2 text-sm desk:flex desk:flex-wrap desk:gap-x-8">
      {items.map(({ kind, name, startsAt, detail, leaveBy }) => (
        <li
          key={kind}
          className="grid grid-cols-[3.25rem_1fr] items-baseline gap-x-2 desk:border-white/25 desk:not-last:border-r desk:not-last:pr-8"
        >
          <span className="font-bold text-lg tabular-nums leading-tight">
            {formatParisTime(startsAt)}
          </span>
          <span className="leading-tight">
            <strong className="block">{name}</strong>
            <span className={leaveBy ? "font-bold text-sun" : ""}>
              {leaveBy ? `Leave by ${formatParisTime(leaveBy)}` : detail}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const options = [
  { id: "now", name: "Current" },
  ...["1", "2", "3", "4", "5"].map((id) => ({ id, name: id })),
];

export function PreviewSwitcher({
  preview,
  onChange,
}: {
  preview: HeaderPreview;
  onChange: (preview: HeaderPreview) => void;
}) {
  return (
    <aside
      aria-label="Try a header"
      className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 mx-auto w-fit max-w-[calc(100vw-16px)] rounded-3xl border-2 border-accent bg-surface px-3 py-1 text-ink text-sm shadow-scene desk:bottom-4 desk:flex desk:items-center desk:gap-6 desk:px-5"
    >
      <Segments
        label="Header design"
        value={preview.option}
        options={options}
        onChange={(id) => {
          const option = previewSchema.shape.option.safeParse(id);
          if (option.success) onChange({ ...preview, option: option.data });
        }}
      />
      <SwitchField
        label="Example booking"
        checked={preview.booking}
        onChange={(booking) => onChange({ ...preview, booking })}
      />
    </aside>
  );
}
