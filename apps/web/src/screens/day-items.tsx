import {
  formatParisTime,
  type Instant,
  minutesBetween,
  parisDate,
  toMs,
} from "@planner/planning-engine";
import {
  CalendarCheck,
  Clock,
  Drama,
  FerrisWheel,
  type LucideIcon,
  MapPin,
  Ticket,
  Utensils,
} from "lucide-react";
import { lazy, type ReactNode, Suspense, useState, useSyncExternalStore } from "react";
import { useCurrentTime } from "../state/clock.ts";
import { type DayItem, type DayPlan, dayPlan } from "../state/day-plan.ts";
import { howSoon } from "../state/day-times.ts";
import { askNothing } from "../state/live-store.ts";
import { type DayEntry, useMyDay } from "../state/my-day.ts";
import { useNextStop } from "../state/next-stop.ts";
import { resortLive } from "../state/resort-live.ts";
import { nextBookingToday } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { DoneFold, Panel, RowButton } from "../ui/controls.tsx";
import { formatDuration } from "../ui/format.ts";
import { DidNotLoadHere } from "./later.tsx";

const EntryEditor = lazy(() =>
  import("./entry-editor.tsx").then(
    ({ EntryEditor }) => ({ default: EntryEditor }),
    () => ({ default: DidNotLoadHere }),
  ),
);

const RestaurantBadge = lazy(() =>
  import("../ui/restaurant-art.tsx").then(
    ({ RestaurantBadge }) => ({ default: RestaurantBadge }),
    () => ({ default: () => <PlainPicture kind="meal" size={32} /> }),
  ),
);

export function useDayPlan(day: string): DayPlan & { isToday: boolean } {
  const { trip, snapshot } = useTrip();
  const { entries } = useMyDay();
  const now = useCurrentTime();
  const { finishedBookingIds } = useNextStop(day);
  const isToday = day === parisDate(now);
  const live = useSyncExternalStore(
    isToday ? resortLive.subscribe : askNothing,
    resortLive.current,
  );
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  const bookings = trip.stage === "own" ? trip.plan.bookings : [];
  const attended = [...snapshot.completedCommitmentIds, ...finishedBookingIds];
  return {
    ...dayPlan(entries, bookings, attended, day, now, performances),
    isToday,
  };
}

const kindIcons: Record<DayItem["kind"], LucideIcon> = {
  ride: FerrisWheel,
  meal: Utensils,
  show: Drama,
  other: MapPin,
};

function PlainPicture({ kind, size }: { kind: DayItem["kind"]; size: 32 | 40 }) {
  const Icon = kindIcons[kind];
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full ${size === 32 ? "size-[32px] bg-surface text-good" : "size-[40px] bg-paper text-accent"}`}
    >
      <Icon aria-hidden="true" size={size / 2} />
    </span>
  );
}

export function ItemPicture({ item: { kind, entry }, size }: { item: DayItem; size: 32 | 40 }) {
  const plain = <PlainPicture kind={kind} size={size} />;
  if (kind !== "meal" || !entry?.placeId || size === 40) return plain;
  return (
    <Suspense fallback={plain}>
      <RestaurantBadge place={{ id: entry.placeId, name: entry.name }} size={32} />
    </Suspense>
  );
}

const PICTURES_ON_THE_FOLD = 4;

function FoldPictures({ items }: { items: DayItem[] }) {
  return (
    <span aria-hidden="true" className="flex shrink-0 -space-x-2">
      {items.slice(-PICTURES_ON_THE_FOLD).map((item) => (
        <span key={item.id} className="rounded-full ring-2 ring-good-soft">
          <ItemPicture item={item} size={32} />
        </span>
      ))}
    </span>
  );
}

export function DoneItems({
  items,
  isToday,
  startOpen,
}: {
  items: DayItem[];
  isToday: boolean;
  startOpen: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <DoneFold
      startOpen={startOpen}
      pictures={<FoldPictures items={items} />}
      title={`${items.length} done${isToday ? " so far" : ""}`}
    >
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <ItemRow item={item} className="flex items-center gap-4 px-4 py-1.5">
              <ItemTime at={item.at} className="w-[3.25rem] font-semibold" />
              <span className="wrap-anywhere min-w-0 flex-1">{item.name}</span>
            </ItemRow>
          </li>
        ))}
      </ul>
    </DoneFold>
  );
}

/** A person's own entries open to be changed. Bookings are changed on the Trip page. */
export function ItemRow({
  item: { entry },
  className,
  children,
}: {
  item: DayItem;
  className: string;
  children: ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);
  if (!entry) return <div className={`min-h-[44px] ${className}`}>{children}</div>;
  return (
    <>
      <RowButton onPress={() => setOpen(true)} className={className}>
        {children}
        <span className="sr-only">Change</span>
      </RowButton>
      <EntryPanel entry={entry} open={isOpen} onOpenChange={setOpen} />
    </>
  );
}

function EntryPanel({
  entry,
  open,
  onOpenChange,
}: {
  entry: DayEntry;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Panel title={entry.name} open={open} onOpenChange={onOpenChange}>
      <Suspense fallback={<p className="min-h-[9rem] text-muted">One moment</p>}>
        <EntryEditor entry={entry} onDone={() => onOpenChange(false)} />
      </Suspense>
    </Panel>
  );
}

function ItemTime({ at, className }: { at: Instant | null; className: string }) {
  return at ? (
    <time dateTime={at} className={`shrink-0 tabular-nums ${className}`}>
      {formatParisTime(at)}
    </time>
  ) : (
    <span className={`shrink-0 text-muted ${className}`}>
      <span aria-hidden="true">–</span>
      <span className="sr-only">Any time</span>
    </span>
  );
}

export function ComingUpItems({ items }: { items: DayItem[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id} className="border-line border-t">
          <ItemRow item={item} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
            <ItemTime at={item.at} className="w-[3.75rem] font-bold text-xl" />
            <span className="min-w-0 flex-1 basis-[7rem]">
              <span className="wrap-anywhere block font-semibold leading-snug first-letter:uppercase">
                {item.name}
              </span>{" "}
              <ItemDetail item={item} />
            </span>
            <StateTag state={item.state} />
          </ItemRow>
        </li>
      ))}
    </ul>
  );
}

export function ItemDetail({ item: { at, booking } }: { item: DayItem }) {
  const { trip, snapshot } = useTrip();
  const now = useCurrentTime();
  const next = booking && nextBookingToday(trip, now);
  const leaveBy = next?.commitment.id === booking?.id ? next?.leaveBy : null;
  const area = booking && snapshot.areas.find(({ id }) => id === booking.areaId)?.name;
  const hasStarted = at !== null && toMs(at) <= toMs(now);
  const soon =
    at === null
      ? "Any time"
      : hasStarted
        ? `Started ${formatDuration(minutesBetween(at, now))} ago`
        : howSoon(at, now);
  return (
    <span className="block text-muted text-sm">
      {soon}
      {leaveBy && !hasStarted && (
        <>
          {", "}
          <strong className="whitespace-nowrap font-semibold text-ink">
            {toMs(leaveBy) <= toMs(now) ? "leave now" : `leave by ${formatParisTime(leaveBy)}`}
          </strong>
        </>
      )}
      {area && <span className="block">{area}</span>}
    </span>
  );
}

const stateTags = {
  booked: { words: "Booked", icon: Ticket, colours: "border-transparent bg-sun text-on-sun" },
  planned: { words: "Planned", icon: Clock, colours: "border-field text-accent" },
  done: {
    words: "Done",
    icon: CalendarCheck,
    colours: "border-transparent bg-good-soft text-good",
  },
};

function StateTag({ state }: { state: DayItem["state"] }) {
  const { words, icon: Icon, colours } = stateTags[state];
  return (
    <span
      className={`flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-semibold text-xs ${colours}`}
    >
      <Icon aria-hidden="true" size={13} />
      {words}
    </span>
  );
}
