import { formatParisTime } from "@planner/planning-engine";
import { ChartNoAxesColumnIncreasing } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Link } from "react-router";
import { rideFacts, UNCHECKED_RIDE } from "../data/ride-facts.ts";
import { parkByFeedId } from "../data/ride-feed.ts";
import { USUAL_QUEUES_YEAR } from "../data/usual-queues.ts";
import {
  type BigRide,
  type BusyLevel,
  type Busyness,
  busyLevels,
  parkBusyness,
  shortestBigRide,
} from "../state/busyness.ts";
import { useCurrentTime } from "../state/clock.ts";
import { type QueuesNow, queuesNow } from "../state/queues.ts";
import { resortLive } from "../state/resort-live.ts";
import { Section } from "../ui/layout.tsx";
import { describeHeight } from "./ride-details.tsx";

const levelWords: Record<BusyLevel, string> = {
  quiet: "Quiet",
  usual: "About usual",
  busy: "Busy",
  "very-busy": "Very busy",
};

const otherWords: Record<
  Exclude<Busyness["status"], "known">,
  { headline: string; detail: string }
> = {
  checking: { headline: "Checking", detail: "Reading the live queues" },
  unknown: { headline: "Unknown", detail: "Live queues aren't available" },
  "too-few-queues": { headline: "Hard to say", detail: "Too few queues are reported" },
  "rides-closed": { headline: "Rides closed", detail: "No rides are open right now" },
};

export function ParkBusyness() {
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const queues = queuesNow(live, Date.parse(useCurrentTime()));
  return (
    <Section title="How busy it is now" icon={ChartNoAxesColumnIncreasing}>
      <div className="divide-y divide-line desk:grid desk:grid-cols-2 desk:gap-x-12 desk:divide-y-0">
        {[...parkByFeedId.values()].map((park) => (
          <Park
            key={park.id}
            name={park.name}
            busyness={parkBusyness(queues, park.id)}
            bigRide={shortestBigRide(queues, park.id)}
          />
        ))}
      </div>
      <p className="mt-1 text-muted text-sm">
        Our own estimate, not a visitor count. It compares live queues with each ride's average for{" "}
        {USUAL_QUEUES_YEAR}. Big rides are thrill rides and those that usually have the longest
        queues.
      </p>
      <p className="flex flex-wrap items-center gap-x-4 text-muted text-sm">
        <span className="tabular-nums">{describeCheck(queues)}</span>
        <Link
          to="/rides"
          viewTransition
          className="inline-flex min-h-[44px] items-center text-accent underline underline-offset-4"
        >
          See every queue
        </Link>
        <a
          href="https://queue-times.com/"
          className="inline-flex min-h-[44px] items-center text-accent underline underline-offset-4"
        >
          Powered by Queue-Times.com
        </a>
      </p>
    </Section>
  );
}

function describeCheck(queues: QueuesNow) {
  if (queues.status === "known")
    return `Checked at ${formatParisTime(new Date(queues.checkedAt).toISOString())}`;
  return queues.status === "checking" ? "Checking now" : "Not checked";
}

function Park({
  name,
  busyness,
  bigRide,
}: {
  name: string;
  busyness: Busyness;
  bigRide: BigRide | null;
}) {
  const { headline, detail } =
    busyness.status === "known"
      ? { headline: levelWords[busyness.level], detail: compareToUsual(busyness.percentOfUsual) }
      : otherWords[busyness.status];
  return (
    <div className="py-3">
      <h3 className="font-semibold">{name}</h3>
      <p className="font-bold text-2xl">{headline}</p>
      <Meter level={busyness.status === "known" ? busyness.level : null} />
      <p className="text-muted text-sm">{detail}</p>
      <div className="mt-3 min-h-[6rem] min-[25.5rem]:min-h-[4.5rem]">
        <h4 className="text-muted text-sm">Shortest big-ride queue</h4>
        {bigRide ? (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">{bigRide.name}</p>
              <p className="text-muted text-sm">
                {describeHeight(rideFacts.get(bigRide.id) ?? UNCHECKED_RIDE)}
              </p>
            </div>
            <p className="shrink-0 font-bold tabular-nums">
              {bigRide.waitMinutes === 0 ? "No queue" : `${bigRide.waitMinutes} min`}
            </p>
          </div>
        ) : (
          <p>{busyness.status === "checking" ? "Checking" : "None reported"}</p>
        )}
      </div>
    </div>
  );
}

function compareToUsual(percentOfUsual: number) {
  if (percentOfUsual === 100) return "Queues are as long as usual";
  const difference = Math.abs(percentOfUsual - 100);
  return `Queues are ${difference}% ${percentOfUsual > 100 ? "longer" : "shorter"} than usual`;
}

function Meter({ level }: { level: BusyLevel | null }) {
  const reached = level === null ? -1 : busyLevels.indexOf(level);
  return (
    <div aria-hidden="true" className="my-1.5 grid grid-cols-4 gap-[3px]">
      {busyLevels.map((step, i) => (
        <span
          key={step}
          className={`h-2 border first:rounded-l-full last:rounded-r-full ${i <= reached ? "border-accent bg-accent forced-colors:bg-[Highlight]" : "border-line bg-line forced-colors:bg-[Canvas]"}`}
        />
      ))}
    </div>
  );
}
