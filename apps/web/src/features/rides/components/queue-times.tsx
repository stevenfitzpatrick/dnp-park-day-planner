import { Hourglass, RefreshCw } from "lucide-react";
import { useState } from "react";
import { RidesLoading } from "@/features/rides/components/ride-list-parts.tsx";
import type { RefreshOutcome } from "@/services/live-store.ts";
import type { Night } from "@/services/themeparks/overnight.ts";
import type { ArrangedRide, QueuesNow } from "@/services/themeparks/queues.ts";
import { type ResortLive, resortLive } from "@/services/themeparks/resort-live.ts";
import { IconButton } from "@/shared/components/ui/button.tsx";
import { FilterArea, FilterButton } from "@/shared/components/ui/filter.tsx";
import { Section } from "@/shared/components/ui/layout.tsx";
import type { Filtering, Starring } from "../types.ts";
import { ClosedForTheNight, describeOutcome } from "./queue-status.tsx";
import { RideFilters } from "./ride-filters.tsx";
import { OpenRides } from "./ride-sections.tsx";

export function QueueTimes({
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
            Live queue times aren’t available right now. We’ll keep trying every few minutes.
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
