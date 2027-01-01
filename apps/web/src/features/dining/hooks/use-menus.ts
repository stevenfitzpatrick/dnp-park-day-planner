import { laterModule, useLaterModule } from "@/shared/hooks/use-later-module.ts";

const menuPrices = laterModule(() => import("../data/menu-prices.ts"));

/** The menus are big, so they load after the first screen. Null until then. */
export function useMenus() {
  const { loaded, isLoading } = useLaterModule(menuPrices);
  return { menus: loaded, isLoading };
}
