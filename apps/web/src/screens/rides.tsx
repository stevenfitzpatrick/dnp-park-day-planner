import { formatParisTime } from "@planner/planning-engine";
import {
  Castle,
  CircleQuestionMark,
  CircleSlash,
  Hourglass,
  type LucideIcon,
  MountainSnow,
  RefreshCw,
  Sparkles,
  Ticket,
  Wrench,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { favourites, useFavourites } from "../state/favourites.ts";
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
import { FavouriteToggle, IconButton, TicketChoice } from "../ui/controls.tsx";
import { glide } from "../ui/glide.ts";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Badge, Section } from "../ui/layout.tsx";
import { RideDetails } from "./ride-details.tsx";
import { Wait } from "./wait.tsx";

const BOTH_PARKS = "both";

const parkTickets = new Map([
  ["disneyland-park", { name: "Disneyland", icon: Castle }],
  ["adventure-world", { name: "Adventure World", icon: MountainSnow }],
]);

const STAR_LANDS_AFTER = 300;

type Starring = {
  justStarred: string | null;
  onCelebrated: () => void;
  choose: (id: string, isFavourite: boolean) => void;
};

const focusStar = (id: string) =>
  document
    .querySelector<HTMLElement>(`[data-glide="${CSS.escape(id)}"] [aria-pressed]`)
    ?.focus({ preventScroll: true });

export function RidesScreen() {
  const { snapshot } = useTrip();
  const { rideIds: favouriteIds } = useFavourites();
  const { live, queues, night } = useLiveQueues();
  const [park, setPark] = useState(BOTH_PARKS);
  const [sortedBy, sortBy] = useSteadyReading(live);
  const [justStarred, setJustStarred] = useState<string | null>(null);
  const starring: Starring = {
    justStarred,
    onCelebrated: () => setJustStarred(null),
    choose: (id, isFavourite) => {
      const rearrange = () => {
        flushSync(() => {
          setJustStarred(isFavourite ? id : null);
          favourites.choose(id, isFavourite);
        });
        focusStar(id);
      };
      glide(rearrange, { lead: id, delay: isFavourite ? STAR_LANDS_AFTER : 0 });
    },
  };
  const arrange = (reading: Queue[]) =>
    arrangeRides({
      queues: reading,
      rides: snapshot.activities.map(({ id, name, areaId }) => ({
        id,
        name,
        parkId: snapshot.areas.find((area) => area.id === areaId)?.parkId ?? null,
      })),
      favouriteIds,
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
        <div className="space-y-4 desk:mx-auto desk:max-w-[46rem] desk:space-y-6">
          {queues.status === "known" && (
            <TicketChoice
              label="Park"
              options={[
                { id: BOTH_PARKS, name: "Both parks", icon: Sparkles },
                ...snapshot.parks.map(({ id, name }) => ({
                  id,
                  ...(parkTickets.get(id) ?? { name, icon: Ticket }),
                })),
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
            starring={starring}
          />
          {queues.status === "known" && (
            <>
              <NotOpen
                title="Temporarily down"
                icon={Wrench}
                rides={rides.down}
                starring={starring}
              />
              <NotOpen title="Closed" icon={CircleSlash} rides={rides.closed} starring={starring} />
              <NotOpen
                title="Status unknown"
                icon={CircleQuestionMark}
                rides={rides.unknown}
                starring={starring}
              />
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
                    We last checked height limits and ride types on 29 December 2026. The sign at
                    the ride has the final say.
                  </p>
                </div>
              </Section>
            </>
          )}
        </div>
      </PageBody>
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
  starring,
}: {
  live: ResortLive;
  queues: QueuesNow;
  night: Night | null;
  rides: ArrangedRide[];
  isSorted: boolean;
  onRefreshed: (reading: ResortLive) => void;
  starring: Starring;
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
          <OpenRides
            rides={rides}
            checkedAt={queues.checkedAt}
            isSorted={isSorted}
            starring={starring}
          />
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
    </div>
  );
}

function OpenRides({
  rides,
  checkedAt,
  isSorted,
  starring,
}: {
  rides: ArrangedRide[];
  checkedAt: number;
  isSorted: boolean;
  starring: Starring;
}) {
  const starred = rides.filter(({ isFavourite }) => isFavourite);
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
      {rides.length === 0 && <p className="font-semibold">No rides are reported open right now.</p>}
      {rides.length > 0 && (
        <div>
          <GroupHeading glideId="favourites">Your favourites</GroupHeading>
          {starred.length > 0 ? (
            <RideRows
              rides={starred}
              aside={(ride) => <Wait minutes={ride.waitMinutes} />}
              starring={starring}
            />
          ) : (
            <p className="text-muted text-sm">Tap a ride's star to keep it here.</p>
          )}
        </div>
      )}
      {others.length > 0 && (
        <div>
          <GroupHeading glideId="others">Other rides</GroupHeading>
          <RideRows
            rides={others}
            aside={(ride) => <Wait minutes={ride.waitMinutes} />}
            starring={starring}
          />
        </div>
      )}
    </div>
  );
}

function NotOpen({
  title,
  icon,
  rides,
  starring,
}: {
  title: string;
  icon: LucideIcon;
  rides: ArrangedRide[];
  starring: Starring;
}) {
  if (rides.length === 0) return null;
  return (
    <Section title={title} icon={icon}>
      <RideRows
        rides={rides}
        aside={({ status }) =>
          status === "refurbishment" && <Badge tone="neutral">Being refurbished</Badge>
        }
        starring={starring}
      />
    </Section>
  );
}

function RideRows({
  rides,
  aside,
  starring,
}: {
  rides: ArrangedRide[];
  aside: (ride: ArrangedRide) => ReactNode;
  starring: Starring;
}) {
  const { snapshot } = useTrip();
  const parkName = (id: string | null) => snapshot.parks.find((park) => park.id === id)?.name;
  return (
    <ul>
      {rides.map((ride) => (
        <li
          key={ride.id}
          data-glide={ride.id}
          className={`relative flex flex-wrap items-start justify-end gap-x-2 border-line border-t py-3.5 first:border-t-0 ${ride.isFavourite ? "favourite-row" : ""}`}
        >
          <div className="min-w-0 flex-1 basis-[6rem]">
            <p className="font-semibold">{ride.name}</p>
            <p className="text-muted text-sm">{parkName(ride.parkId)}</p>
          </div>
          <div className="mr-[-10px] flex max-w-full items-center gap-1">
            {aside(ride)}
            <FavouriteToggle
              name={ride.name}
              pressed={ride.isFavourite}
              celebrating={ride.id === starring.justStarred}
              onCelebrated={starring.onCelebrated}
              onChange={(isFavourite) => starring.choose(ride.id, isFavourite)}
            />
          </div>
          <div className="basis-full pt-1.5">
            <RideDetails ride={ride} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function GroupHeading({ glideId, children }: { glideId: string; children: ReactNode }) {
  return (
    <h3 data-glide={glideId} className="pt-1 font-bold text-title">
      {children}
    </h3>
  );
}
