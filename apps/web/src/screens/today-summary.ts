import { formatParisTime } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";
import { hoursOn, parkHoursFor, showsOnDay } from "../state/day-times.ts";
import { bookingsOn } from "../state/trip.ts";
import { parks, useDay, useTodaysShows } from "./day-cards.tsx";
import { useRestaurantsOn } from "./restaurants-card.tsx";

export function useTodaySummary() {
  return {
    shows: useShowSummary(),
    restaurants: useRestaurantSummary(),
    parks: useParkSummary(),
    bookings: useBookingSummary(),
  };
}

function useShowSummary() {
  const { status, performances, day, now } = useTodaysShows();
  if (status === "checking") return "Checking";
  const { upcoming, finished } = showsOnDay(performances, day, now);
  if (upcoming.length > 0) return `${upcoming.length} still to come`;
  return finished > 0 ? "Finished for today" : "Times unknown";
}

function useRestaurantSummary() {
  const { today } = useDay();
  const { hours, lands } = useRestaurantsOn(today);
  if (hours.status === "checking") return "Checking";
  if (!lands) return "Hours unknown";
  const open = lands
    .flatMap(({ types }) => types.flatMap(({ restaurants }) => restaurants))
    .filter(({ state }) => state.kind === "open").length;
  return `${open || "None"} open now`;
}

function useParkSummary() {
  const { today } = useDay();
  const store = parkHoursFor(today, today);
  const feed = useSyncExternalStore(store.subscribe, store.current);
  if (feed.status === "checking") return "Checking";
  const known =
    feed.status === "known"
      ? feed.parks.flatMap((schedule) => {
          const hours = hoursOn(schedule, today);
          return hours
            ? [`${formatParisTime(hours.opensAt)} to ${formatParisTime(hours.closesAt)}`]
            : [];
        })
      : [];
  const [first] = known;
  if (!first) return "Hours unknown";
  return known.length === parks.length && known.every((hours) => hours === first)
    ? first
    : "See each park";
}

function useBookingSummary() {
  const { trip, today } = useDay();
  return `${bookingsOn(trip, today).length || "None"} today`;
}
