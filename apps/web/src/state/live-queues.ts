import { useSyncExternalStore } from "react";
import { useCurrentTime } from "./clock.ts";
import { nightOfReading } from "./overnight.ts";
import { parkHours } from "./park-hours.ts";
import { queuesNow, queuesOvernight } from "./queues.ts";
import { resortLive } from "./resort-live.ts";

export function useNight(subscribe = resortLive.subscribe) {
  const live = useSyncExternalStore(subscribe, resortLive.current);
  const hours = useSyncExternalStore(parkHours.subscribe, parkHours.current);
  const now = useCurrentTime();
  const night = nightOfReading(hours, live, now);
  return { live, now, night, isCheckingHours: hours.status === "checking" };
}

export function useLiveQueues(subscribe = resortLive.subscribe) {
  const { live, now, night } = useNight(subscribe);
  return { live, night, queues: night ? queuesOvernight(live) : queuesNow(live, Date.parse(now)) };
}
