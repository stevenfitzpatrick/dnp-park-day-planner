import { formatParisTime } from "@planner/planning-engine";
import {
  CircleQuestionMark,
  CircleSlash,
  Hourglass,
  type LucideIcon,
  RefreshCw,
  Sparkles,
  Ticket,
  User,
  Wrench,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { favourites, useFavourites } from "../state/favourites.ts";
import { useLiveQueues } from "../state/live-queues.ts";
import type { RefreshOutcome } from "../state/live-store.ts";
import type { Night } from "../state/overnight.ts";
import {
  type ArrangedRide,
  arrangeRides,
  MEDIUM_WAIT_UP_TO,
  type Queue,
  type QueuesNow,
  SHORT_WAIT_UP_TO,
} from "../state/queues.ts";
import { type ResortLive, resortLive } from "../state/resort-live.ts";
import { passesFilters, type RideFilterId, rideFilters } from "../state/ride-filters.ts";
import { loadRidesView, type RidesView, saveRidesView } from "../state/rides-view.ts";
import { returnToStart } from "../state/section-in-view.ts";
import { useTrip } from "../state/trip-context.tsx";
import {
  FavouriteToggle,
  FilterArea,
  FilterButton,
  FilterPanel,
  IconButton,
  PinnedFilterButton,
  SwitchField,
  TicketChoice,
  ToggleChoice,
} from "../ui/controls.tsx";
import { glide } from "../ui/glide.ts";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Badge, Section } from "../ui/layout.tsx";
import { parkTickets } from "../ui/park-tickets.ts";
import { publishHeight } from "../ui/publish-height.ts";
import { RideDetails } from "./ride-details.tsx";
import { GroupHeading, RidesLoading, rideRow } from "./ride-row.tsx";
import { SingleRiderWait, Wait } from "./wait.tsx";

const BOTH_PARKS = "both";

const LOOKS = ["1", "2", "3", "4", "5"] as const;
const SHORT_NAMES: Record<string, string> = {
  "adventure-world": "Adventure",
  "disneyland-park": "Disneyland",
};

const STAR_LANDS_AFTER = 300;

const publishBarHeight = publishHeight("--pinned-bar-height");

type Starring = {
  justStarred: string | null;
  onCelebrated: () => void;
  choose: (id: string, isFavourite: boolean) => void;
};

type Filtering = {
  chosen: RideFilterId[];
  rides: ArrangedRide[];
  choose: (id: RideFilterId, isOn: boolean) => void;
};

const focusStar = (id: string) =>
  document
    .querySelector<HTMLElement>(`[data-glide="${CSS.escape(id)}"] [aria-pressed]`)
    ?.focus({ preventScroll: true });

const focusedRide = () =>
  document.activeElement?.closest<HTMLElement>("[data-glide]")?.dataset.glide;

const subscribeSliding = (render: () => void) =>
  resortLive.subscribe(() => {
    const focused = focusedRide();
    glide(() => {
      flushSync(render);
      if (focused && focusedRide() !== focused) focusStar(focused);
    });
  });

export function RidesScreen() {
  const { snapshot } = useTrip();
  const { rideIds: favouriteIds } = useFavourites();
  const { live, queues, night } = useLiveQueues(subscribeSliding);
  const [view, setView] = useState(loadRidesView);
  const parkId = snapshot.parks.some(({ id }) => id === view.parkId) ? view.parkId : null;
  const chosenFilters = view.filters;
  const show = (change: Partial<RidesView>) => {
    const next = { ...view, ...change };
    setView(next);
    saveRidesView(next);
  };
  const [look, setLook] = useState<(typeof LOOKS)[number]>("3");
  const openFilters = () => {
    if (!list.current) return;
    returnToStart(list.current);
    const filter = list.current.querySelector<HTMLElement>("[aria-expanded]");
    if (filter?.getAttribute("aria-expanded") === "false") filter.click();
  };
  const list = useRef<HTMLDivElement>(null);
  const choosePark = (id: string) => {
    flushSync(() => show({ parkId: id === BOTH_PARKS ? null : id }));
    if (list.current) returnToStart(list.current);
  };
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
      parkId,
    });
  const everyRide = arrange(queues.status === "known" ? queues.rides : []);
  const matching = (group: ArrangedRide[]) =>
    group.filter((ride) => passesFilters(ride, chosenFilters));
  const rides = {
    open: matching(everyRide.open),
    down: matching(everyRide.down),
    closed: matching(everyRide.closed),
    unknown: matching(everyRide.unknown),
  };
  const filtering: Filtering = {
    chosen: chosenFilters,
    rides: Object.values(everyRide).flat(),
    choose: (id, isOn) =>
      show({
        filters: [...chosenFilters.filter((other) => other !== id), ...(isOn ? [id] : [])],
      }),
  };
  return (
    <>
      <PageTitle title="Rides" />
      <div className="look-switcher">
        <ToggleChoice
          label="Look"
          options={LOOKS.map((id) => ({ id, name: id }))}
          value={look}
          onChange={setLook}
        />
      </div>
      <PageBody>
        <div className="space-y-4 desk:mx-auto desk:max-w-[46rem] desk:space-y-6">
          {queues.status !== "unknown" && (
            <div
              ref={publishBarHeight}
              data-look={look}
              className="pinned-bar phone:-mt-2 phone:mb-2 [--solid-to:calc(100%-8px)]"
            >
              <TicketChoice
                label="Park"
                options={[
                  {
                    id: BOTH_PARKS,
                    name: "Both parks",
                    shortName: look === "5" ? "Both" : "Both parks",
                    icon: Sparkles,
                  },
                  ...snapshot.parks.map(({ id, name }) => ({
                    id,
                    shortName: SHORT_NAMES[id] ?? name,
                    ...(parkTickets.get(id) ?? { name, icon: Ticket }),
                  })),
                ]}
                value={parkId ?? BOTH_PARKS}
                onChange={choosePark}
              />
              {look === "5" && (
                <PinnedFilterButton chosen={chosenFilters.length} onPress={openFilters} />
              )}
            </div>
          )}
          <div ref={list} className="below-pinned-bar">
            <QueueTimes
              live={live}
              queues={queues}
              night={night}
              rides={rides.open}
              starring={starring}
              filtering={filtering}
            />
          </div>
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
                    Single rider is a free queue that fills empty seats, so your group is split up.
                    It can close while the ride stays open.
                  </p>
                  <p>
                    Parent swap is for when a child can't ride. One adult rides while another waits
                    with the child, then they swap without queueing again. The resort has no public
                    list of rides, so ours is from a fan guide. Ask staff at the entrance first.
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
  starring,
  filtering,
}: {
  live: ResortLive;
  queues: QueuesNow;
  night: Night | null;
  rides: ArrangedRide[];
  starring: Starring;
  filtering: Filtering;
}) {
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
  const matches = filtering.chosen.length > 0 && queues.status === "known" && !night;
  return (
    <FilterArea>
      <Section
        title="Queue times"
        icon={Hourglass}
        action={
          <div className="flex items-center gap-1">
            {queues.status !== "unknown" && <FilterButton chosen={filtering.chosen.length} />}
            <IconButton label="Refresh queue times" variant="onCard" onPress={refresh}>
              <RefreshCw
                aria-hidden="true"
                size={20}
                className={refreshing ? "motion-safe:animate-spin" : ""}
              />
            </IconButton>
          </div>
        }
      >
        {queues.status !== "unknown" && <RideFilters filtering={filtering} />}
        <p role="status" className="min-h-5 text-sm font-semibold">
          {refreshing
            ? "Checking the queues again."
            : queues.status === "checking"
              ? "Checking the queues."
              : outcome
                ? describeOutcome(outcome, night !== null)
                : matches && describeMatches(rides.length)}
        </p>
        {queues.status === "checking" && <RidesLoading />}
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
              starring={starring}
              chosenFilters={filtering.chosen}
            />
          ))}
      </Section>
    </FilterArea>
  );
}

const describeMatches = (count: number) =>
  count === 0
    ? "No open rides match."
    : `${count} open ${count === 1 ? "ride matches" : "rides match"}.`;

function RideFilters({ filtering: { chosen, rides, choose } }: { filtering: Filtering }) {
  return (
    <FilterPanel>
      <div className="mt-2 mb-3 grid gap-x-10 rounded-2xl bg-paper px-4 py-2 desk:grid-cols-2">
        {rideFilters.map(({ id, name, accepts }) => (
          <SwitchField
            key={id}
            label={rides.length > 0 ? `${name} (${rides.filter(accepts).length})` : name}
            checked={chosen.includes(id)}
            onChange={(isOn) => choose(id, isOn)}
          />
        ))}
      </div>
    </FilterPanel>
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
  starring,
  chosenFilters,
}: {
  rides: ArrangedRide[];
  checkedAt: number;
  starring: Starring;
  chosenFilters: RideFilterId[];
}) {
  const isFiltered = chosenFilters.length > 0;
  const showSingleRider = chosenFilters.includes("single-rider");
  const starred = rides.filter(({ isFavourite }) => isFavourite);
  const others = rides.filter(({ isFavourite }) => !isFavourite);
  return (
    <div className="arrives space-y-2">
      <p className="text-muted text-sm">
        Open rides, shortest queue first. Checked at{" "}
        <span className="tabular-nums">{formatParisTime(new Date(checkedAt).toISOString())}</span>.
      </p>
      {showSingleRider && rides.length > 0 && (
        <p
          aria-hidden="true"
          className="flex items-center gap-1.5 font-semibold text-accent text-sm desk:hidden"
        >
          <User size={16} className="shrink-0" /> is the single rider wait in minutes.
        </p>
      )}
      {rides.length === 0 && !isFiltered && (
        <p className="font-semibold">No rides are reported open right now.</p>
      )}
      {rides.length > 0 && (
        <div>
          <GroupHeading glideId="favourites">Your favourites</GroupHeading>
          {starred.length > 0 ? (
            <RideRows
              rides={starred}
              aside={(ride) => <Wait minutes={ride.waitMinutes} />}
              starring={starring}
              showSingleRider={showSingleRider}
            />
          ) : (
            <p className="text-muted text-sm">
              {isFiltered ? "No open favourites match." : "Tap a ride's star to keep it here."}
            </p>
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
            showSingleRider={showSingleRider}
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
  showSingleRider = false,
}: {
  rides: ArrangedRide[];
  aside: (ride: ArrangedRide) => ReactNode;
  starring: Starring;
  showSingleRider?: boolean;
}) {
  const { snapshot } = useTrip();
  const parkName = (id: string | null) => snapshot.parks.find((park) => park.id === id)?.name;
  return (
    <ul>
      {rides.map((ride) => {
        const singleRiderWait = showSingleRider ? (ride.singleRider?.waitMinutes ?? null) : null;
        return (
          <li
            key={ride.id}
            data-glide={ride.id}
            className={`${rideRow.row} ${ride.isFavourite ? "favourite-row" : ""}`}
          >
            <div className={rideRow.name}>
              <p className="font-semibold">{ride.name}</p>
              <p className="text-muted text-sm">{parkName(ride.parkId)}</p>
            </div>
            <div className={rideRow.aside}>
              {aside(ride)}
              {singleRiderWait !== null && <SingleRiderWait minutes={singleRiderWait} />}
              <FavouriteToggle
                name={ride.name}
                pressed={ride.isFavourite}
                celebrating={ride.id === starring.justStarred}
                onCelebrated={starring.onCelebrated}
                onChange={(isFavourite) => starring.choose(ride.id, isFavourite)}
              />
            </div>
            <div className={rideRow.details}>
              <RideDetails ride={ride} singleRiderBesideWait={singleRiderWait !== null} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
