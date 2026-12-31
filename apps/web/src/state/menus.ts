import { useSyncExternalStore } from "react";

type Menus = typeof import("../screens/meal-menu.tsx");

let menus: Menus | "loading" | "unavailable" | undefined;
const listeners = new Set<() => void>();

async function load() {
  menus = "loading";
  menus = await import("../screens/meal-menu.tsx").catch(() => "unavailable" as const);
  for (const listener of listeners) listener();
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
