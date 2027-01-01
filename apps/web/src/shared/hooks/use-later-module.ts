import { useSyncExternalStore } from "react";

const WAIT_FOR = 3000;

export function laterModule<Loaded extends object>(load: () => Promise<Loaded>) {
  let state: Loaded | "loading" | "unavailable" | undefined;
  const listeners = new Set<() => void>();

  const show = (next: Loaded | "unavailable") => {
    state = next;
    for (const listener of listeners) listener();
  };

  async function start() {
    state = "loading";
    const giveUp = setTimeout(() => show("unavailable"), WAIT_FOR);
    const loaded = await load().catch(() => "unavailable" as const);
    clearTimeout(giveUp);
    show(loaded);
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (state === undefined || state === "unavailable") void start();
    return () => {
      listeners.delete(listener);
    };
  }

  return { subscribe, current: () => state };
}

export function useLaterModule<Loaded extends object>(
  module: ReturnType<typeof laterModule<Loaded>>,
): { loaded: Loaded | null; isLoading: boolean } {
  const current = useSyncExternalStore(module.subscribe, module.current);
  return {
    loaded: typeof current === "object" ? current : null,
    isLoading: current === undefined || current === "loading",
  };
}
