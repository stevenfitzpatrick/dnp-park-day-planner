import { formatParisTime } from "@planner/planning-engine";
import {
  CircleQuestionMark,
  CircleSlash,
  Hourglass,
  type LucideIcon,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link } from "react-router";
import { useLiveQueues } from "../state/live-queues.ts";
import type { RefreshOutcome } from "../state/live-store.ts";
import type { Night } from "../state/overnight.ts";
import {
  type ArrangedRide,
  arrangeRides,
  keepOrder,
  MEDIUM_WAIT_UP_TO,
  type Queue,
  type QueuesNow,
  SHORT_WAIT_UP_TO,
} from "../state/queues.ts";
import { type ResortLive, resortLive } from "../state/resort-live.ts";
import { useSteadyReading } from "../state/steady-reading.ts";
import { useTrip } from "../state/trip-context.tsx";
import { IconButton, ToggleChoice } from "../ui/controls.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Badge, Section, SplitList, SplitRow } from "../ui/layout.tsx";
import { RideDetails } from "./ride-details.tsx";
import { Wait } from "./wait.tsx";

const BOTH_PARKS = "both";

export function RidesScreen() {
  const { trip, snapshot } = useTrip();
  const { live, queues, night } = useLiveQueues();
  const [park, setPark] = useState(BOTH_PARKS);
  const [sortedBy, sortBy] = useSteadyReading(live);
  const arrange = (reading: Queue[]) =>
    arrangeRides({
      queues: reading,
      rides: snapshot.activities.map(({ id, name, areaId }) => ({
        id,
        name,
        parkId: snapshot.areas.find((area) => area.id === areaId)?.parkId ?? null,
      })),
      favouriteIds: trip.plan.preferences.favouriteIds,
      parkId: park === BOTH_PARKS ? null : park,
    });
  const rides = arrange(queues.status === "known" ? queues.rides : []);
  const open = keepOrder(
    rides.open,
    arrange(sortedBy.status === "known" ? sortedBy.queues.rides : []).open,
  );
  const isSorted = open.every(({ id }, place) => id === rides.open[place]?.id);
  return (
    <>
      <PageTitle title="Rides" />
      <PageBody>
        {queues.status === "known" && (
          <ToggleChoice
            label="Park"
            options={[
              { id: BOTH_PARKS, name: "Both parks" },
              ...snapshot.parks.map(({ id, name }) => ({ id, name })),
            ]}
            value={park}
            onChange={setPark}
          />
        )}
        <QueueTimes
          live={live}
          queues={queues}
          night={night}
          rides={open}
          isSorted={isSorted}
          onRefreshed={sortBy}
        />
        {queues.status === "known" && (
          <>
            <NotOpen title="Temporarily down" icon={Wrench} rides={rides.down} />
            <NotOpen title="Closed" icon={CircleSlash} rides={rides.closed} />
            <NotOpen title="Status unknown" icon={CircleQuestionMark} rides={rides.unknown} />
            <Section title="About this list">
              <div className="space-y-2 text-muted text-sm">
                <p>
                  Green queues are up to {SHORT_WAIT_UP_TO} min, amber up to {MEDIUM_WAIT_UP_TO}{" "}
                  min, and red is longer.
                </p>
                <p>
                  Premier Access is a paid pass for a shorter queue, sold in the resort's own app.
                </p>
                <p>
                  We last checked height limits and ride types on 29 December 2026. The sign at the
                  ride has the final say.
                </p>
              </div>
            </Section>
          </>
        )}
      </PageBody>{" "}
    </>
  );
}

function QueueTimes({
  live,
  queues,
  night,
  rides,
  isSorted,
  onRefreshed,
}: {
  live: ResortLive;
  queues: QueuesNow;
  night: Night | null;
  rides: ArrangedRide[];
  isSorted: boolean;
  onRefreshed: (reading: ResortLive) => void;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState<{ outcome: RefreshOutcome; seen: ResortLive }>();
  const outcome = !refreshing && result?.seen === live ? result.outcome : undefined;
  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    const outcome = await resortLive.refreshNow();
    setResult({ outcome, seen: resortLive.current() });
    onRefreshed(resortLive.current());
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
      <p role="status" className="min-h-5 text-sm font-semibold">
        {refreshing
          ? "Checking the queues again."
          : outcome && describeOutcome(outcome, night !== null)}
      </p>
      {queues.status === "checking" && <p className="text-muted">Checking the queues.</p>}
      {queues.status === "unknown" && (
        <p className="text-muted">
          Live queue times aren't available right now. We'll keep trying every few minutes.
        </p>
      )}
      {queues.status === "known" &&
        (night ? (
          <ClosedForTheNight night={night} checkedAt={queues.checkedAt} />
        ) : (
          <OpenRides rides={rides} checkedAt={queues.checkedAt} isSorted={isSorted} />
        ))}
    </Section>
  );
}

const refreshOutcomes: Record<RefreshOutcome, string> = {
  updated: "Queue times updated.",
  "already-recent": "Already up to date. We check again every 5 minutes.",
  failed: "We couldn't refresh the queues. Please try again.",
};

const describeOutcome = (outcome: RefreshOutcome, atNight: boolean) =>
  atNight && outcome === "already-recent" ? "Already up to date." : refreshOutcomes[outcome];

function ClosedForTheNight({
  night: { checksResumeAt },
  checkedAt,
}: {
  night: Night;
  checkedAt: number;
}) {
  return (
    <div className="space-y-2">
      <p className="font-semibold">The parks are closed.</p>
      <p className="text-muted text-sm">
        {checksResumeAt
          ? `Live queue times start again at ${formatParisTime(checksResumeAt)}.`
          : "Live queue times start again before the parks open."}{" "}
        Checked at {formatParisTime(new Date(checkedAt).toISOString())}.
      </p>
      <FavouritesLink />
    </div>
  );
}

function FavouritesLink() {
  const { trip } = useTrip();
  return (
    <Link
      viewTransition
      to="/trip#preferences"
      className="inline-flex min-h-[44px] items-center text-accent underline underline-offset-4"
    >
      {trip.plan.preferences.favouriteIds.length > 0
        ? "Change your favourites"
        : "Choose favourites to see them first"}
    </Link>
  );
}

function OpenRides({
  rides,
  checkedAt,
  isSorted,
}: {
  rides: ArrangedRide[];
  checkedAt: number;
  isSorted: boolean;
}) {
  const favourites = rides.filter(({ isFavourite }) => isFavourite);
  const others = rides.filter(({ isFavourite }) => !isFavourite);
  return (
    <div className="space-y-2">
      <p className="text-muted text-sm">
        {isSorted
          ? "Open rides, shortest queue first."
          : "New waits are in. Refresh to sort again."}{" "}
        Checked at{" "}
        <span className="tabular-nums">{formatParisTime(new Date(checkedAt).toISOString())}</span>.
      </p>
      <FavouritesLink />
      {rides.length === 0 && <p className="font-semibold">No rides are reported open right now.</p>}
      {favourites.length > 0 && (
        <div>
          <GroupHeading>Your favourites</GroupHeading>
          <RideRows rides={favourites} aside={(ride) => <Wait minutes={ride.waitMinutes} />} />
        </div>
      )}
      {others.length > 0 && (
        <div>
          {favourites.length > 0 && <GroupHeading>Other rides</GroupHeading>}
          <RideRows rides={others} aside={(ride) => <Wait minutes={ride.waitMinutes} />} />
        </div>
      )}
    </div>
  );
}

function NotOpen({
  title,
  icon,
  rides,
}: {
  title: string;
  icon: LucideIcon;
  rides: ArrangedRide[];
}) {
  if (rides.length === 0) return null;
  return (
    <Section title={title} icon={icon}>
      <RideRows
        rides={rides}
        aside={({ status, isFavourite }) => (
          <span className="flex flex-wrap gap-1.5 @min-[15rem]:justify-end">
            {isFavourite && <Badge tone="neutral">Your favourite</Badge>}
            {status === "refurbishment" && <Badge tone="neutral">Being refurbished</Badge>}
          </span>
        )}
      />
    </Section>
  );
}

function RideRows({
  rides,
  aside,
}: {
  rides: ArrangedRide[];
  aside: (ride: ArrangedRide) => ReactNode;
}) {
  const { snapshot } = useTrip();
  const parkName = (id: string | null) => snapshot.parks.find((park) => park.id === id)?.name;
  const half = Math.ceil(rides.length / 2);
  const list = (part: ArrangedRide[]) => (
    <SplitList>
      {part.map((ride) => (
        <SplitRow key={ride.id} aside={aside(ride)} below={<RideDetails ride={ride} />}>
          <p className="font-semibold">{ride.name}</p>
          <p className="text-muted text-sm">{parkName(ride.parkId)}</p>
        </SplitRow>
      ))}
    </SplitList>
  );
  return (
    <div className="desk:grid desk:grid-cols-2 desk:items-start desk:gap-x-12">
      {list(rides.slice(0, half))}
      {rides.length > half && (
        <div className="border-line border-t desk:border-t-0">{list(rides.slice(half))}</div>
      )}
    </div>
  );
}

function GroupHeading({ children }: { children: ReactNode }) {
  return <h3 className="pt-1 font-bold text-title">{children}</h3>;
}
