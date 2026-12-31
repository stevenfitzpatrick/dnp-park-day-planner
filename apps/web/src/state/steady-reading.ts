import { useEffect, useEffectEvent, useState } from "react";
import { newlyOpenRides } from "./queues.ts";
import { type ResortLive, resortLive } from "./resort-live.ts";

const CATCH_UP_FOR = 15_000;

export function useSteadyReading(
  live: ResortLive,
  onRidesOpened: (rideIds: string[], sort: () => void) => void,
): [ResortLive, (next: ResortLive) => void] {
  const [held, setHeld] = useState({ reading: live, followUntil: 0 });
  const announce = useEffectEvent(onRidesOpened);
  useEffect(() => {
    const catchUp = () => {
      if (document.visibilityState === "visible")
        setHeld((now) => ({ ...now, followUntil: Date.now() + CATCH_UP_FOR }));
    };
    document.addEventListener("visibilitychange", catchUp);
    return () => document.removeEventListener("visibilitychange", catchUp);
  }, []);
  useEffect(() => {
    let seen = resortLive.current();
    return resortLive.subscribe(() => {
      const reading = resortLive.current();
      if (reading.status !== "known") return;
      const opened =
        seen.status === "known" ? newlyOpenRides(seen.queues.rides, reading.queues.rides) : [];
      seen = reading;
      if (opened.length > 0) announce(opened, () => setHeld((now) => ({ ...now, reading })));
    });
  }, []);
  const follows =
    live.status === "known" &&
    live !== held.reading &&
    (held.reading.status !== "known" || live.measuredAt <= held.followUntil);
  if (follows) setHeld({ ...held, reading: live });
  return [follows ? live : held.reading, (reading) => setHeld({ reading, followUntil: 0 })];
}
