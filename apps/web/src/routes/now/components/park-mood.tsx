import { formatParisTime, type Instant, minutesBetween } from "@planner/planning-engine";
import { type LucideIcon, MoonStar, Sunrise, Sunset } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Link } from "react-router";
import { type ExtraMagicTime, extraMagicTime } from "@/features/rides/utils/extra-magic-time.ts";
import {
  type ClosedMood,
  describeOpening,
  type ParkState,
  parkHours,
  type ResortState,
  resortState,
} from "@/services/themeparks/park-hours.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { SplitList, SplitRow } from "@/shared/components/ui/layout.tsx";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { formatDuration } from "@/shared/utils/format.ts";

export const moodWords: Record<
  ClosedMood,
  { label: string; headline: string; body: string; icon: LucideIcon }
> = {
  sleeping: {
    label: "Closed for now",
    headline: "Disneyland is sleeping",
    body: "Rest your feet. The next adventure starts when the gates open.",
    icon: MoonStar,
  },
  "opening-soon": {
    label: "Opening soon",
    headline: "Disneyland is waking up",
    body: "Nearly time. Check your tickets and pick a first ride.",
    icon: Sunrise,
  },
  "closing-soon": {
    label: "Closing soon",
    headline: "Disneyland is getting sleepy",
    body: "Time for one last favourite. Check its queue before you walk over.",
    icon: Sunset,
  },
};

export function useResortState(): {
  state: ResortState;
  earlyEntry: ExtraMagicTime | null;
  now: Instant;
} {
  const hours = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const live = useSyncExternalStore(resortLive.subscribe, resortLive.current);
  const now = useCurrentTime();
  return {
    state: resortState(hours, live, now),
    earlyEntry: extraMagicTime(hours, now),
    now,
  };
}

function describe(state: ParkState, now: Instant): { status: string; time: string } {
  switch (state.mood) {
    case "unknown":
      return { status: "Hours unknown", time: "" };
    case "sleeping":
      return { status: "Sleeping", time: describeOpening(state.opensAt, now) };
    case "opening-soon":
      return {
        status: state.earlyEntryNow
          ? "Early entry now, for guests who have it"
          : `Opening soon, in ${formatDuration(minutesBetween(now, state.opensAt))}`,
        time: describeOpening(state.opensAt, now),
      };
    case "closing-soon":
      return {
        status: `Closing soon, in ${formatDuration(minutesBetween(now, state.closesAt))}`,
        time: `Closes at ${formatParisTime(state.closesAt)}`,
      };
    case "open":
      return { status: "Open", time: `Closes at ${formatParisTime(state.closesAt)}` };
  }
}

export function ParkMoodList({ parks, now }: { parks: ParkState[]; now: Instant }) {
  return (
    <SplitList>
      {parks.map((state) => {
        const { status, time } = describe(state, now);
        return (
          <SplitRow key={state.park.id} aside={<span className="font-bold">{time}</span>}>
            <p className="font-semibold">{state.park.name}</p>
            <p className="text-muted text-sm">{status}</p>
          </SplitRow>
        );
      })}
    </SplitList>
  );
}

export function QueueTimesLink() {
  return (
    <Link
      viewTransition
      to="/rides"
      className="-mx-2 inline-flex min-h-[44px] items-center rounded-lg px-2 text-accent underline underline-offset-4"
    >
      See live queue times
    </Link>
  );
}
