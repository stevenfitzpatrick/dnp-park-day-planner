import type { ArrangedRide } from "@/services/themeparks/queues.ts";
import type { RideFilterId } from "./utils/ride-filters.ts";

export type Starring = {
  justStarred: string | null;
  onCelebrated: () => void;
  choose: (id: string, isFavourite: boolean) => void;
};

export type Filtering = {
  chosen: RideFilterId[];
  rides: ArrangedRide[];
  choose: (id: RideFilterId, isOn: boolean) => void;
};
