import type { ReactNode } from "react";
import { InYourDay } from "@/features/day-plan/components/day-adding.tsx";
import { RidePicture } from "@/features/rides/components/ride-art.tsx";
import { RideDetails } from "@/features/rides/components/ride-details.tsx";
import { rideRow } from "@/features/rides/components/ride-list-parts.tsx";
import { SingleRiderWait } from "@/features/rides/components/wait.tsx";
import { useTrip } from "@/features/trips/state/trip-context.tsx";
import type { ArrangedRide } from "@/services/themeparks/queues.ts";
import { FavouriteToggle } from "@/shared/components/ui/favourite-toggle.tsx";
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
            <span className={rideRow.picture}>
              <RidePicture id={ride.id} />
            </span>
            <div className={rideRow.name}>
              <p className="font-semibold leading-snug">{ride.name}</p>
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
                <InYourDay
                  thing={{ kind: "ride", placeId: ride.id, name: ride.name }}
                  when="now"
                  corner
                />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
