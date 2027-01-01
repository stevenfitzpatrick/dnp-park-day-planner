import { CircleQuestionMark, CircleSlash, Sparkles, Ticket, Wrench } from "lucide-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PageBody, PageTitle } from "@/app/layout/hero.tsx";
import { parkTickets } from "@/features/resort/components/park-tickets.ts";
import { QueueTimes } from "@/features/rides/components/queue-times.tsx";
import { NotOpen } from "@/features/rides/components/ride-sections.tsx";
import { useLiveQueues } from "@/features/rides/hooks/use-live-queues.ts";
import { favourites, useFavourites } from "@/features/rides/state/favourites.ts";
import { loadRidesView, type RidesView, saveRidesView } from "@/features/rides/state/rides-view.ts";
import type { Filtering, Starring } from "@/features/rides/types.ts";
import { passesFilters } from "@/features/rides/utils/ride-filters.ts";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import {
  type ArrangedRide,
  arrangeRides,
  MEDIUM_WAIT_UP_TO,
  type Queue,
  SHORT_WAIT_UP_TO,
} from "@/services/themeparks/queues.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { Section } from "@/shared/components/ui/layout.tsx";
import { TicketChoice } from "@/shared/components/ui/toggle.tsx";
import { returnToStart } from "@/shared/hooks/section-in-view.ts";
import { glide } from "@/shared/utils/glide.ts";
import { publishHeight } from "@/shared/utils/publish-height.ts";

const BOTH_PARKS = "both";

const STAR_LANDS_AFTER = 300;

const publishBarHeight = publishHeight("--pinned-bar-height");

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
      <PageBody>
        <div className="space-y-4 desk:mx-auto desk:max-w-[46rem] desk:space-y-6">
          {queues.status !== "unknown" && (
            <div
              ref={publishBarHeight}
              className="pinned-bar phone:-mt-2 phone:mb-2 slim-when-pinned"
            >
              <TicketChoice
                label="Park"
                options={[
                  { id: BOTH_PARKS, name: "Both parks", icon: Sparkles },
                  ...snapshot.parks.map(({ id, name }) => ({
                    id,
                    ...(parkTickets.get(id) ?? { name, icon: Ticket }),
                  })),
                ]}
                value={parkId ?? BOTH_PARKS}
                onChange={choosePark}
              />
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
                    Premier Access is a paid pass for a shorter queue, sold in the resort’s own app.
                  </p>
                  <p>
                    Single rider is a free queue that fills empty seats, so your group is split up.
                    It can close while the ride stays open.
                  </p>
                  <p>
                    Parent swap is for when a child can’t ride. One adult rides while another waits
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
