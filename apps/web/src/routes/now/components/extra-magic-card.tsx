import { formatParisTime, type Instant, minutesBetween, toMs } from "@planner/planning-engine";
import { BedDouble, WandSparkles } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Wait } from "@/features/rides/components/wait.tsx";
import { useLiveQueues } from "@/features/rides/hooks/use-live-queues.ts";
import {
  type ExtraMagicTime,
  plannedRides,
  type RideNow,
  ridesNow,
} from "@/features/rides/utils/extra-magic-time.ts";
import { type EarlyRideHours, earlyRideHours } from "@/services/themeparks/early-ride-hours.ts";
import type { QueueStatus, QueuesNow } from "@/services/themeparks/queues.ts";
import { Badge, SplitList, SplitRow } from "@/shared/components/ui/layout.tsx";
import { formatDuration } from "@/shared/utils/format.ts";
import { QueueTimesLink } from "./park-mood.tsx";

export function extraMagicWords({ phase, startsAt, endsAt }: ExtraMagicTime, now: Instant) {
  return phase === "on"
    ? {
        label: `On now, until ${formatParisTime(endsAt)}`,
        headline: "Extra Magic Time is on",
        icon: WandSparkles,
      }
    : {
        label: `Starts at ${formatParisTime(startsAt)}`,
        headline: `Extra Magic Time in ${formatDuration(minutesBetween(now, startsAt))}`,
        icon: WandSparkles,
      };
}

export function ExtraMagicCard({ magicTime, now }: { magicTime: ExtraMagicTime; now: Instant }) {
  const hours = useSyncExternalStore(earlyRideHours.subscribe, earlyRideHours.current);
  const { queues } = useLiveQueues();
  const isOn = magicTime.phase === "on";
  return (
    <div className="space-y-4">
      {isOn ? (
        <TimeLeft magicTime={magicTime} now={now} />
      ) : (
        <p className="font-semibold">Rides due to open early</p>
      )}
      <div
        className={`grid content-start items-start gap-x-12 gap-y-5 desk:grid-cols-2 ${isOn ? "min-h-[54rem] desk:min-h-[33rem]" : "min-h-[31rem] desk:min-h-[13rem]"}`}
      >
        {magicTime.sessions.map((session) => (
          <Park key={session.park.id} session={session} hours={hours} queues={queues} />
        ))}
      </div>
      <div className="space-y-2 text-muted text-sm">
        <p>{describeSource(isOn, hours, queues)}</p>
        <p className="flex items-center gap-2">
          <BedDouble aria-hidden="true" size={18} className="shrink-0" />
          For Disney Hotel guests and others who have it. Bring your MagicPass and park ticket.
        </p>
      </div>
      {isOn && <QueueTimesLink />}
    </div>
  );
}

function TimeLeft({
  magicTime: { startsAt, endsAt, opensToAllAt },
  now,
}: {
  magicTime: ExtraMagicTime;
  now: Instant;
}) {
  const passed = (100 * (toMs(now) - toMs(startsAt))) / (toMs(endsAt) - toMs(startsAt));
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-x-4 font-semibold">
        <p>{formatDuration(minutesBetween(now, endsAt))} left</p>
        {opensToAllAt && <p>Everyone else at {formatParisTime(opensToAllAt)}</p>}
      </div>
      <div
        aria-hidden="true"
        className="mt-1.5 h-2.5 overflow-hidden rounded-full border border-line bg-line forced-colors:bg-[Canvas]"
      >
        <div
          className="h-full bg-accent bg-linear-to-r from-accent to-accent-end forced-colors:bg-[Highlight]"
          style={{ width: `${passed}%` }}
        />
      </div>
    </div>
  );
}

function Park({
  session,
  hours,
  queues,
}: {
  session: ExtraMagicTime["sessions"][number];
  hours: EarlyRideHours;
  queues: QueuesNow;
}) {
  const { park, startsAt, endsAt, hasStarted } = session;
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-bold text-lg text-title">{park.name}</h3>
        <p className="text-muted text-sm tabular-nums">
          {formatParisTime(startsAt)} to {formatParisTime(endsAt)}
        </p>
      </div>
      {hasStarted ? (
        <RidesOpenNow
          rides={ridesNow(session, hours, queues)}
          isChecking={hours.status === "checking" || queues.status === "checking"}
        />
      ) : (
        <PlannedRides
          rides={plannedRides(session, hours, queues)}
          startsAt={startsAt}
          isChecking={hours.status === "checking"}
        />
      )}
    </div>
  );
}

function NoRides({ isChecking }: { isChecking: boolean }) {
  return (
    <p className="pt-2">
      {isChecking
        ? "Checking which rides open early"
        : "Early rides unknown. Check the park's app."}
    </p>
  );
}

function PlannedRides({
  rides,
  startsAt,
  isChecking,
}: {
  rides: ReturnType<typeof plannedRides>;
  startsAt: Instant;
  isChecking: boolean;
}) {
  if (rides.length === 0) return <NoRides isChecking={isChecking} />;
  return (
    <ul className="arrives flex flex-wrap gap-2 pt-2">
      {rides.map(({ id, name, opensAt }) => (
        <li
          key={id}
          className="rounded-2xl border border-line bg-paper px-3 py-1 font-semibold text-sm"
        >
          {name}
          {toMs(opensAt) > toMs(startsAt) && `, from ${formatParisTime(opensAt)}`}
        </li>
      ))}
    </ul>
  );
}

const notOpenWords: Record<Exclude<QueueStatus, "open">, string> = {
  closed: "Not open yet",
  down: "Stopped for now",
  refurbishment: "Being refurbished",
  unknown: "Status unknown",
};

function RidesOpenNow({ rides, isChecking }: { rides: RideNow[]; isChecking: boolean }) {
  if (isChecking || rides.length === 0) return <NoRides isChecking={isChecking} />;
  return (
    <div className="arrives">
      <SplitList>
        {rides.map(({ id, name, status, waitMinutes }) => (
          <SplitRow
            key={id}
            aside={
              status === "open" ? (
                <Wait minutes={waitMinutes} />
              ) : (
                <Badge tone="neutral">{notOpenWords[status]}</Badge>
              )
            }
          >
            <p className="font-semibold">{name}</p>
          </SplitRow>
        ))}
      </SplitList>
    </div>
  );
}

function describeSource(isOn: boolean, hours: EarlyRideHours, queues: QueuesNow): string {
  const missing =
    hours.status === "known" && hours.missingNames.length > 0
      ? ` We could not check ${hours.missingNames.join(", ")}.`
      : "";
  if (!isOn) return `Planned from each ride's listed hours, so it can change on the day.${missing}`;
  if (hours.status === "checking" || queues.status === "checking")
    return "Checking the live queues.";
  return queues.status === "known"
    ? `Live queues, checked at ${formatParisTime(new Date(queues.checkedAt).toISOString())}.${missing}`
    : `Live queues aren't available right now, so these are the planned rides.${missing}`;
}
