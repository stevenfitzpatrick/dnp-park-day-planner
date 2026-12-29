import { useEffect, useState } from "react";
import type { ResortLive } from "./resort-live.ts";

const CATCH_UP_FOR = 15_000;

export function useSteadyReading(live: ResortLive): [ResortLive, (next: ResortLive) => void] {
  const [held, setHeld] = useState({ reading: live, followUntil: 0 });
  useEffect(() => {
    const catchUp = () => {
      if (document.visibilityState === "visible")
        setHeld((now) => ({ ...now, followUntil: Date.now() + CATCH_UP_FOR }));
    };
    document.addEventListener("visibilitychange", catchUp);
    return () => document.removeEventListener("visibilitychange", catchUp);
  }, []);
  const follows =
    live.status === "known" &&
    live !== held.reading &&
    (held.reading.status !== "known" || live.measuredAt <= held.followUntil);
  if (follows) setHeld({ ...held, reading: live });
  return [follows ? live : held.reading, (reading) => setHeld({ reading, followUntil: 0 })];
}
