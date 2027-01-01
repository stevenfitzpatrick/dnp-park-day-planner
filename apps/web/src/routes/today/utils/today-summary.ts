import { useRestaurantsOn } from "@/features/dining/components/restaurants-card.tsx";
import { useDay, useTodaysShows } from "@/features/resort/components/day-cards.tsx";
import { showsOnDay } from "@/services/themeparks/day-times.ts";

export function useTodaySummary() {
  return {
    shows: useShowSummary(),
    restaurants: useRestaurantSummary(),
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
