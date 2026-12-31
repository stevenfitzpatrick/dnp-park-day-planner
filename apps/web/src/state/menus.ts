import { useSyncExternalStore } from "react";

const WAIT_FOR = 3000;

type Menus = typeof import("../screens/meal-menu.tsx");

let menus: Menus | "loading" | "unavailable" | undefined;
const listeners = new Set<() => void>();

const show = (next: Menus | "unavailable") => {
  menus = next;
  for (const listener of listeners) listener();
};

async function load() {
  menus = "loading";
  const giveUp = setTimeout(() => show("unavailable"), WAIT_FOR);
  const loaded = await import("../screens/meal-menu.tsx").catch(() => "unavailable" as const);
  clearTimeout(giveUp);
  show(loaded);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (menus === undefined || menus === "unavailable") void load();
  return () => {
    listeners.delete(listener);
  };
}

/** The menus are big, so they load after the first screen. Null until then. */
export function useMenus(): { menus: Menus | null; isLoading: boolean } {
  const current = useSyncExternalStore(subscribe, () => menus);
  return {
    menus: typeof current === "object" ? current : null,
    isLoading: current === undefined || current === "loading",
  };
}
