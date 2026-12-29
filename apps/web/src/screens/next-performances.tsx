import { formatParisTime } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";
import { useCurrentTime } from "../state/clock.ts";
import {
  type NextPerformance,
  nextPerformance,
  type PerformanceKind,
  resortPerformances,
} from "../state/performances.ts";
import { formatDuration } from "../ui/format.ts";

const labels: Record<PerformanceKind, string> = { parade: "Next Parade", show: "Next Show" };
const quietAnswers = {
  checking: "checking",
  unknown: "time unknown",
  "none-left": "no more listed today",
};

export function NextPerformances() {
  const live = useSyncExternalStore(resortPerformances.subscribe, resortPerformances.current);
  const now = useCurrentTime();
  return (
    <div className="order-3 w-full space-y-1 pt-1 text-sm desk:order-none desk:flex desk:w-auto desk:flex-wrap desk:gap-x-8 desk:space-y-0 desk:pt-0">
      <NextOne kind="parade" next={nextPerformance(live, "parade", now)} />
      <NextOne kind="show" next={nextPerformance(live, "show", now)} />
    </div>
  );
}

function NextOne({ kind, next }: { kind: PerformanceKind; next: NextPerformance }) {
  if (next.status !== "known")
    return (
      <p>
        {labels[kind]}: {quietAnswers[next.status]}
      </p>
    );
  const { name, park, startsAt } = next.performance;
  return (
    <p>
      {labels[kind]}: <strong>{name}</strong> at{" "}
      <time dateTime={startsAt} className="tabular-nums">
        {formatParisTime(startsAt)}
      </time>
      <span className="hidden desk:inline">
        , in {formatDuration(next.startsInMinutes)}
        {park && `, ${park}`}
      </span>
    </p>
  );
}
