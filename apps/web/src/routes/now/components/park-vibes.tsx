import { formatParisMonth, type Instant, parisDate } from "@planner/planning-engine";
import {
  ArrowRight,
  CircleSlash,
  Hourglass,
  type LucideIcon,
  RollerCoaster,
  Sparkles,
} from "lucide-react";
import { describeHeight } from "@/features/rides/components/ride-details.tsx";
import type { Closure, ClosureReason, ParkClosures } from "@/features/rides/hooks/use-closures.ts";
import {
  type BigRide,
  type BusyLevel,
  type Busyness,
  busyLevels,
  parkBusyness,
  shortestBigRide,
} from "@/features/rides/utils/busyness.ts";
import { SeasonTag } from "@/features/seasons/components/season-tag.tsx";
import { rideFacts, UNCHECKED_RIDE } from "@/services/themeparks/catalog/ride-facts.ts";
import { parkByFeedId } from "@/services/themeparks/catalog/ride-feed.ts";
import type { QueuesNow } from "@/services/themeparks/queues.ts";
import { ButtonLink } from "@/shared/components/ui/button.tsx";
import { Badge, Section } from "@/shared/components/ui/layout.tsx";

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

export function ParkVibes({
  queues,
  closures,
  now,
}: {
  queues: QueuesNow;
  closures: ParkClosures["byPark"];
  now: Instant;
}) {
  return (
    <Section title="Park vibes" icon={Sparkles}>
      <SeasonTag />
      <div className="divide-y-2 divide-line desk:grid desk:grid-cols-2 desk:divide-x-2 desk:divide-y-0">
        {[...parkByFeedId.values()].map((park) => (
          <Park
            key={park.id}
            name={park.name}
            busyness={parkBusyness(queues, park.id)}
            bigRide={shortestBigRide(queues, park.id)}
            closures={closures.get(park.id) ?? []}
            now={now}
          />
        ))}
      </div>
      <div className="mt-1.5 grid desk:mt-2 desk:justify-items-start">
        <ButtonLink to="/rides">
          <Hourglass aria-hidden="true" size={20} className="text-accent" /> See live queue times
          <ArrowRight aria-hidden="true" size={20} className="text-accent" />
        </ButtonLink>
      </div>
    </Section>
  );
}

function Park({
  name,
  busyness,
  bigRide,
  closures,
  now,
}: {
  name: string;
  busyness: Busyness;
  bigRide: BigRide | null;
  closures: Closure[];
  now: Instant;
}) {
  const { headline, detail } =
    busyness.status === "known"
      ? { headline: levelWords[busyness.level], detail: compareToUsual(busyness.percentOfUsual) }
      : otherWords[busyness.status];
  return (
    <div className="py-5 first:pt-0 last:pb-3 desk:my-3 desk:py-0 desk:last:pb-0 desk:last:pl-8 desk:first:pr-8">
      <h3 className="font-semibold">{name}</h3>
      <p className="font-bold text-2xl">{headline}</p>
      <Meter level={busyness.status === "known" ? busyness.level : null} />
      <p className="text-muted text-sm">{detail}</p>
      <div className="mt-4 min-h-[4.5rem]">
        <PartHeading icon={RollerCoaster}>Shortest big-ride queue</PartHeading>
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
      <div className="mt-4">
        <PartHeading icon={CircleSlash}>Closed right now</PartHeading>
        {busyness.status in noClosureList ? (
          <p className={closureRow}>{noClosureList[busyness.status]}</p>
        ) : (
          <Closures closures={closures} now={now} />
        )}
      </div>
    </div>
  );
}

function PartHeading({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <h4 className="mb-0.5 flex items-center gap-2 font-bold text-accent">
      <Icon aria-hidden="true" size={18} className="shrink-0" />
      {children}
    </h4>
  );
}

const closureRow = "flex min-h-8 items-center justify-between gap-3 py-0.5";
const MOST_CLOSURES = 5;

const noClosureList: Partial<Record<Busyness["status"], string>> = {
  checking: "Checking",
  unknown: "Unknown",
  "rides-closed": "All rides",
};

function Closures({ closures, now }: { closures: Closure[]; now: Instant }) {
  const more = closures.length - MOST_CLOSURES;
  if (closures.length === 0) return <p className={closureRow}>No surprises</p>;
  return (
    <>
      <ul>
        {closures.slice(0, MOST_CLOSURES).map(({ id, name, reason }) => (
          <li key={id} className={closureRow}>
            <span className="min-w-0 font-semibold">{name}</span>
            <span className="shrink-0">
              <Badge tone={reason.kind === "stopped" ? "warn" : "neutral"}>
                {describeReason(reason, now)}
              </Badge>
            </span>
          </li>
        ))}
      </ul>
      {more > 0 && <p className="text-muted text-sm">And {more} more on the Rides screen</p>}
    </>
  );
}

const reasonWords: Record<Exclude<ClosureReason["kind"], "long-term">, string> = {
  stopped: "Stopped for now",
  refurbishment: "Being refurbished",
  "closed-today": "Closed today",
  "not-opened-today": "Not opened today",
};

function describeReason(reason: ClosureReason, now: Instant) {
  if (reason.kind !== "long-term") return reasonWords[reason.kind];
  const month = formatParisMonth(reason.since);
  const thisYear = parisDate(now).slice(0, 4);
  return `Since ${month.replace(` ${thisYear}`, "")}`;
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
