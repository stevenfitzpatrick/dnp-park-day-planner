import type { ReactNode } from "react";
import { InYourDay } from "@/features/day-plan/components/day-adding.tsx";
import { rideGoes } from "@/features/day-plan/state/my-day.ts";
import { GoTrail } from "@/features/rides/components/go-trail.tsx";
import { RidePicture } from "@/features/rides/components/ride-art.tsx";
import { RideDetails } from "@/features/rides/components/ride-details.tsx";
import { rideRow } from "@/features/rides/components/ride-list-parts.tsx";
import { SingleRiderWait } from "@/features/rides/components/wait.tsx";
import { useTrip, useTrips } from "@/features/trips/state/trip-context.tsx";
import { tripCovering } from "@/features/trips/state/trip-store.ts";
import type { ArrangedRide } from "@/services/themeparks/queues.ts";
import { FavouriteToggle } from "@/shared/components/ui/favourite-toggle.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import type { Starring } from "../types.ts";

export function RideRows({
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
  const { snapshot, entries } = useTrip();
  const { state } = useTrips();
  const today = useToday();
  const dates = tripCovering(state, today)?.trip.plan.dates;
  const goes = rideGoes(entries, dates ?? { first: today, last: today });
  const parkName = (id: string | null) => snapshot.parks.find((park) => park.id === id)?.name;
  return (
    <ul>
      {rides.map((ride) => {
        const singleRiderWait = showSingleRider ? (ride.singleRider?.waitMinutes ?? null) : null;
        const ridden = goes.get(ride.id) ?? 0;
        return (
          <li
            key={ride.id}
            data-glide={ride.id}
            className={`${rideRow.row} ${ride.isFavourite ? "favourite-row" : ""}`}
          >
            <span className={`relative size-[52px] ${rideRow.picture}`}>
              <RidePicture id={ride.id} />
              {ridden > 0 && <GoTrail goes={ridden} />}
            </span>
            <div className={rideRow.name}>
              <p className="font-semibold leading-snug">
                {ride.name}
                {ridden > 0 && <Goes count={ridden} />}
              </p>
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
            {ride.status !== "refurbishment" && (
              <span className={rideRow.add}>
                <InYourDay thing={{ kind: "ride", placeId: ride.id, name: ride.name }} when="now" />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Goes({ count }: { count: number }) {
  return (
    <>
      {" "}
      <span className="whitespace-nowrap font-semibold text-muted text-xs">
        {count === 1 ? "1 go" : `${count} goes`}
      </span>
    </>
  );
}
