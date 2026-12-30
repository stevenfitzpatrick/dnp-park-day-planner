import { showsOnDay } from "../state/day-times.ts";
import { bookingsOn } from "../state/trip.ts";
import { useDay, useTodaysShows } from "./day-cards.tsx";
import { useRestaurantsOn } from "./restaurants-card.tsx";

export function useTodaySummary() {
  return {
    shows: useShowSummary(),
    restaurants: useRestaurantSummary(),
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

function useBookingSummary() {
  const { trip, today } = useDay();
  return `${bookingsOn(trip, today).length || "None"} today`;
}
