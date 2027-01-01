import { useSyncExternalStore } from "react";
import { useDay } from "@/features/resort/hooks/use-day.tsx";
import { askNothing } from "@/services/live-store.ts";
import { showsOnDay } from "@/services/themeparks/day-times.ts";
import { resortLive } from "@/services/themeparks/resort-live.ts";
import { showSchedules } from "./show-schedules.ts";

export function useShowsOn(day: string) {
  const { now, today } = useDay();
  const isToday = day === today;
  const live = useSyncExternalStore(
    isToday ? resortLive.subscribe : askNothing,
    resortLive.current,
  );
  const schedules = useSyncExternalStore(
    isToday ? askNothing : showSchedules.subscribe,
    showSchedules.current,
  );
  const feed = isToday ? live : schedules;
  const performances = feed.status === "known" ? (feed.performances ?? []) : [];
  return { status: feed.status, upcoming: showsOnDay(performances, day, now).upcoming };
}
