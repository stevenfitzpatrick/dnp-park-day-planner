import { formatParisTime } from "@planner/planning-engine";
import { Hourglass, RefreshCw } from "lucide-react";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { useCurrentTime } from "../state/clock.ts";
import type { RefreshOutcome } from "../state/live-store.ts";
import {
  arrangeQueues,
  MEDIUM_WAIT_UP_TO,
  type Queue,
  type QueueStatus,
  queuesNow,
  SHORT_WAIT_UP_TO,
  waitLength,
} from "../state/queues.ts";
import { type ResortLive, resortLive } from "../state/resort-live.ts";
import { useTrip } from "../state/trip-context.tsx";
import { IconButton, ToggleChoice } from "../ui/controls.tsx";
import { Badge, Section, SplitList, SplitRow } from "../ui/layout.tsx";
import { RideDetails } from "./ride-details.tsx";

const BOTH_PARKS = "both";

export function QueueTimes() {
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const queues = queuesNow(live, Date.parse(useCurrentTime()));
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState<{ outcome: RefreshOutcome; seen: ResortLive }>();
  const outcome = !refreshing && result?.seen === live ? result.outcome : undefined;
  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    const outcome = await resortLive.refreshNow();
    setResult({ outcome, seen: resortLive.current() });
    setRefreshing(false);
  };
  return (
    <Section
      title="Queue times"
      icon={Hourglass}
      action={
        <IconButton label="Refresh queue times" variant="onCard" onPress={refresh}>
          <RefreshCw
            aria-hidden="true"
            size={20}
            className={refreshing ? "motion-safe:animate-spin" : ""}
          />
        </IconButton>
      }
    >
      <p role="status" className="text-sm font-semibold">
        {refreshing ? "Checking the queues again." : outcome && refreshOutcomes[outcome]}
      </p>
      {queues.status === "checking" && <p className="text-muted">Checking the queues.</p>}
      {queues.status === "unknown" && (
        <p className="text-muted">
          Live queue times aren't available right now. We'll keep trying every few minutes.
        </p>
      )}
      {queues.status === "known" && (
        <KnownQueues rides={queues.rides} checkedAt={queues.checkedAt} />
      )}
    </Section>
  );
}

const refreshOutcomes: Record<RefreshOutcome, string> = {
  updated: "Queue times updated.",
  "already-recent": "Already up to date. We check again every 5 minutes.",
  failed: "We couldn't refresh the queues. Please try again.",
};

function KnownQueues({ rides, checkedAt }: { rides: Queue[]; checkedAt: number }) {
  const { trip, snapshot } = useTrip();
  const [park, setPark] = useState(BOTH_PARKS);
  const { favourites, others } = arrangeQueues({
    queues: rides,
    rides: snapshot.activities.map(({ id, name, areaId }) => ({
      id,
      name,
      parkId: snapshot.areas.find((area) => area.id === areaId)?.parkId ?? null,
    })),
    favouriteIds: trip.plan.preferences.favouriteIds,
    parkId: park === BOTH_PARKS ? null : park,
  });
  const parkName = (id: string | null) => snapshot.parks.find((p) => p.id === id)?.name;
  const list = (queues: Queue[]) => (
    <SplitList>
      {queues.map((queue) => (
        <SplitRow
          key={queue.id}
          aside={<Wait queue={queue} />}
          below={<RideDetails ride={queue} />}
        >
          <p className="font-semibold">{queue.name}</p>
          <p className="text-muted text-sm">{parkName(queue.parkId)}</p>
        </SplitRow>
      ))}
    </SplitList>
  );
  const rows = (queues: Queue[]) => {
    const half = Math.ceil(queues.length / 2);
    return (
      <div className="desk:grid desk:grid-cols-2 desk:items-start desk:gap-x-12">
        {list(queues.slice(0, half))}
        {queues.length > half && (
          <div className="border-line border-t desk:border-t-0">{list(queues.slice(half))}</div>
        )}
      </div>
    );
  };
  return (
    <div className="space-y-3">
      <p className="text-muted text-sm">
        Live from the parks, checked at{" "}
        <span className="tabular-nums">{formatParisTime(new Date(checkedAt).toISOString())}</span>.
        Shortest queue first. Green is up to {SHORT_WAIT_UP_TO} min, amber up to {MEDIUM_WAIT_UP_TO}{" "}
        min, and red is longer.
      </p>
      <ToggleChoice
        label="Park"
        options={[
          { id: BOTH_PARKS, name: "Both parks" },
          ...snapshot.parks.map(({ id, name }) => ({ id, name })),
        ]}
        value={park}
        onChange={setPark}
      />
      <Link
        to="/trip"
        className="inline-flex min-h-[44px] items-center text-accent underline underline-offset-4"
      >
        {trip.plan.preferences.favouriteIds.length > 0
          ? "Change your favourites"
          : "Choose favourites to see them first"}
      </Link>
      {[...favourites, ...others].every(({ status }) => status !== "open") && (
        <p className="font-semibold">No rides are reported open right now.</p>
      )}
      {favourites.length > 0 && (
        <div>
          <GroupHeading>Your favourites</GroupHeading>
          {rows(favourites)}
        </div>
      )}
      <div>
        {favourites.length > 0 && <GroupHeading>Other rides</GroupHeading>}
        {rows(others)}
      </div>
      <p className="text-muted text-sm">
        Premier Access is a paid pass for a shorter queue, sold in the resort's own app. We last
        checked height limits and ride types on 29 December 2026. The sign at the ride has the final
        say.
      </p>
    </div>
  );
}

function GroupHeading({ children }: { children: ReactNode }) {
  return <h3 className="pt-1 font-bold text-title">{children}</h3>;
}

const notOpen: Record<Exclude<QueueStatus, "open">, string> = {
  down: "Temporarily down",
  closed: "Closed",
  refurbishment: "Being refurbished",
  unknown: "Status unknown",
};

const waitColours = {
  short: "bg-good-soft text-good",
  medium: "bg-warn-soft text-warn",
  long: "bg-bad-soft text-bad",
};

function Wait({ queue: { status, waitMinutes } }: { queue: Queue }) {
  if (status !== "open") return <Badge tone="neutral">{notOpen[status]}</Badge>;
  if (waitMinutes === null) return <Badge tone="neutral">Open, wait unknown</Badge>;
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-xl px-3 py-1 font-bold text-sm ${waitColours[waitLength(waitMinutes)]}`}
    >
      {waitMinutes === 0 ? (
        <span className="text-lg">No queue</span>
      ) : (
        <>
          <span className="text-2xl tabular-nums">{waitMinutes}</span> min
        </>
      )}
    </span>
  );
}
