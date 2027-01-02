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
  FerrisWheel,
  type LucideIcon,
  MapPin,
  Ticket,
  Utensils,
} from "lucide-react";
import { Fragment, lazy, type ReactNode, Suspense, useState, useSyncExternalStore } from "react";
import { ShowIcon } from "@/features/entertainment/components/show-icon.ts";
import { useTrip, useTrips } from "@/features/trips/state/trip-context.tsx";
import { tripCovering } from "@/features/trips/state/trip-store.ts";
import { nextBookingToday } from "@/features/trips/utils/trip.ts";
import { askNothing } from "@/services/live-store.ts";
import { howSoon } from "@/services/themeparks/day-times.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { DidNotLoadHere } from "@/shared/components/did-not-load-here.tsx";
import { RowButton } from "@/shared/components/ui/button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { DoneFold } from "@/shared/components/ui/disclosure.tsx";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { formatDuration } from "@/shared/utils/format.ts";
import type { DayEntry } from "../state/my-day.ts";
import { type DayItem, type DayPlan, dayPlan } from "../utils/day-plan.ts";
import { itemFacts } from "../utils/item-facts.ts";
import { useNextStop } from "../utils/next-stop.ts";

const EntryEditor = lazy(() =>
  import("./entry-editor.tsx").then(
    ({ EntryEditor }) => ({ default: EntryEditor }),
    () => ({ default: DidNotLoadHere }),
  ),
);

const RestaurantBadge = lazy(() =>
  import("@/features/dining/components/restaurant-art.tsx").then(
    ({ RestaurantBadge }) => ({ default: RestaurantBadge }),
    () => ({ default: () => <PlainPicture kind="meal" size={32} /> }),
  ),
);

export function useDayPlan(day: string): DayPlan & { isToday: boolean } {
  const { trip, snapshot, entries } = useTrip();
  const { state } = useTrips();
  const now = useCurrentTime();
  const { finishedBookingIds } = useNextStop(day);
  const isToday = day === parisDate(now);
  const live = useSyncExternalStore(
    isToday ? resortLive.subscribe : askNothing,
    resortLive.current,
  );
  const performances = live.status === "known" ? (live.performances ?? []) : [];
  const source = tripCovering(state, day)?.trip ?? trip;
  const bookings = source.stage === "own" ? source.plan.bookings : [];
  const attended = [...snapshot.completedCommitmentIds, ...finishedBookingIds];
  return {
    ...dayPlan(entries, bookings, attended, day, now, performances),
    isToday,
  };
}

const kindIcons: Record<DayItem["kind"], LucideIcon> = {
  ride: FerrisWheel,
  meal: Utensils,
  show: ShowIcon,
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
              <span className="min-w-0 flex-1">
                <span className="wrap-anywhere block leading-snug">{item.name}</span>{" "}
                <Facts item={item} />
              </span>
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
            <span className="flex min-w-0 flex-1 basis-[10rem] flex-wrap items-center gap-x-3 gap-y-1">
              <span className="min-w-0 flex-1 basis-[7rem]">
                <span className="wrap-anywhere block font-semibold leading-snug first-letter:uppercase">
                  {item.name}
                </span>{" "}
                <ItemDetail item={item} />
              </span>
              <StateTag state={item.state} />
            </span>
          </ItemRow>
        </li>
      ))}
    </ul>
  );
}

const Facts = ({ item }: { item: DayItem }) => (
  <span className="block text-muted text-sm">
    {itemFacts(item).map((fact, index) => (
      <Fragment key={fact}>
        {index > 0 && " · "}
        <span className="whitespace-nowrap">{fact}</span>
      </Fragment>
    ))}
  </span>
);

export function ItemDetail({ item }: { item: DayItem }) {
  const { at, booking } = item;
  const { trip } = useTrip();
  const now = useCurrentTime();
  const next = booking && nextBookingToday(trip, now);
  const leaveBy = next?.commitment.id === booking?.id ? next?.leaveBy : null;
  const hasStarted = at !== null && toMs(at) <= toMs(now);
  const soon =
    at === null
      ? "Any time"
      : hasStarted
        ? `Started ${formatDuration(minutesBetween(at, now))} ago`
        : howSoon(at, now);
  return (
    <>
      <span className="block text-muted text-sm tabular-nums">
        {soon}
        {leaveBy && !hasStarted && (
          <>
            {", "}
            <strong className="whitespace-nowrap font-semibold text-ink">
              {toMs(leaveBy) <= toMs(now) ? "leave now" : `leave by ${formatParisTime(leaveBy)}`}
            </strong>
          </>
        )}
      </span>{" "}
      <Facts item={item} />
    </>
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
