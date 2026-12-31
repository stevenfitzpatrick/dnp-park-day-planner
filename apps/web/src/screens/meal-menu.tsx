import { ScrollText } from "lucide-react";
import { menuFor } from "../data/menus/index.ts";
import { OpenMenu } from "./restaurant-menu.tsx";

export const adultPriceOf = ({ id, name }: { id: string; name: string }) =>
  menuFor(id, name)?.cost?.adult.from ?? null;

export function MealMenu({ id, name }: { id: string; name: string }) {
  const menu = menuFor(id, name);
  if (!menu) return null;
  return (
    <OpenMenu
      place={{ id, name }}
      menu={menu}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg font-semibold text-accent underline underline-offset-4"
    >
      <ScrollText aria-hidden="true" size={18} className="shrink-0" /> See menu
    </OpenMenu>
  );
}
