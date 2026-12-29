import { formatParisTime } from "@planner/planning-engine";
import { Hourglass } from "lucide-react";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { useCurrentTime } from "../state/clock.ts";
import { arrangeQueues, type Queue, type QueueStatus, queuesNow } from "../state/queues.ts";
import { resortLive } from "../state/resort-live.ts";
import { useTrip } from "../state/trip-context.tsx";
import { ShowMore, ToggleChoice } from "../ui/controls.tsx";
import { formatDuration } from "../ui/format.ts";
import { Badge, Section, SplitList, SplitRow } from "../ui/layout.tsx";

const SHOWN_AT_FIRST = 8;
const BOTH_PARKS = "both";

export function QueueTimes() {
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const queues = queuesNow(live, Date.parse(useCurrentTime()));
  return (
    <Section title="Queue times" icon={Hourglass}>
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
  const rows = (queues: Queue[]) => (
    <SplitList>
      {queues.map((queue) => (
        <SplitRow key={queue.id} aside={<Wait queue={queue} />}>
          <p className="font-semibold">{queue.name}</p>
          <p className="text-muted text-sm">{parkName(queue.parkId)}</p>
        </SplitRow>
      ))}
    </SplitList>
  );
  const rest = others.slice(SHOWN_AT_FIRST);
  return (
    <div className="space-y-3">
      <p className="text-muted text-sm">
        Live from the parks, checked at{" "}
        <span className="tabular-nums">{formatParisTime(new Date(checkedAt).toISOString())}</span>.
        Shortest queue first.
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
        {rows(others.slice(0, SHOWN_AT_FIRST))}
        {rest.length > 0 && (
          <ShowMore label={`Show ${rest.length} more rides`}>{rows(rest)}</ShowMore>
        )}
      </div>
      <Link
        to="/trip"
        className="inline-flex min-h-[44px] items-center text-accent underline underline-offset-4"
      >
        {trip.plan.preferences.favouriteIds.length > 0
          ? "Change your favourites"
          : "Choose favourites to see them first"}
      </Link>
    </div>
  );
}

function GroupHeading({ children }: { children: ReactNode }) {
  return <h3 className="pt-1 font-bold text-title">{children}</h3>;
}

const notOpen = {
  down: { tone: "warn", label: "Temporarily down" },
  closed: { tone: "bad", label: "Closed" },
  refurbishment: { tone: "bad", label: "Being refurbished" },
  unknown: { tone: "neutral", label: "Status unknown" },
} as const satisfies Record<Exclude<QueueStatus, "open">, object>;

function Wait({ queue: { status, waitMinutes } }: { queue: Queue }) {
  if (status !== "open") return <Badge tone={notOpen[status].tone}>{notOpen[status].label}</Badge>;
  if (waitMinutes === null) return <Badge tone="good">Open, wait unknown</Badge>;
  return (
    <span className="font-bold tabular-nums">
      {waitMinutes === 0 ? "No queue" : formatDuration(waitMinutes)}
    </span>
  );
}
