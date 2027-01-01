import { formatParisTime } from "@planner/planning-engine";
import { type LucideIcon, User } from "lucide-react";
import { GroupHeading } from "@/features/rides/components/ride-list-parts.tsx";
import { Wait } from "@/features/rides/components/wait.tsx";
import type { RideFilterId } from "@/features/rides/utils/ride-filters.ts";
import type { ArrangedRide } from "@/services/themeparks/queues.ts";
import { Badge, Section } from "@/shared/components/ui/layout.tsx";
import type { Starring } from "../types.ts";
import { RideRows } from "./ride-rows.tsx";

export function OpenRides({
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

export function NotOpen({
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
