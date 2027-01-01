import { formatParisTime, type Instant, minutesBetween } from "@planner/planning-engine";
import { type DayShow, evenGap, howSoon } from "@/services/themeparks/day-times.ts";
import { formatDuration } from "@/shared/utils/format.ts";

const HURRY_MINUTES = 10;

export function Countdown({ at, now }: { at: Instant; now: Instant }) {
  const hurry = minutesBetween(now, at) <= HURRY_MINUTES;
  return (
    <p className={`text-sm ${hurry ? "font-bold text-warn" : "text-muted"}`}>{howSoon(at, now)}</p>
  );
}

const timeTag =
  "rounded-lg border border-line bg-surface px-2 py-0.5 font-bold text-ink tabular-nums";

export function LaterTimes({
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
