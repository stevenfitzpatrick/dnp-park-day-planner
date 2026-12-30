import { parisDate } from "@planner/planning-engine";
import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

export const currentMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;

export function onEachMinute(listener: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const waitForNextMinute = () => {
    timer = setTimeout(
      () => {
        listener();
        waitForNextMinute();
      },
      MINUTE - (Date.now() % MINUTE),
    );
  };
  waitForNextMinute();
  document.addEventListener("visibilitychange", listener);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

export function useCurrentTime(): string {
  return new Date(useSyncExternalStore(onEachMinute, currentMinute)).toISOString();
}

export function useToday(): string {
  return useSyncExternalStore(onEachMinute, () =>
    parisDate(new Date(currentMinute()).toISOString()),
  );
}
