import { formatShortDay } from "@planner/planning-engine";
import { Cake, Ghost, type LucideIcon, TreePine } from "lucide-react";
import type { SeasonTheme } from "../data/seasons.ts";
import { useSeason } from "../hooks/season.ts";

const icons: Record<SeasonTheme, LucideIcon> = {
  christmas: TreePine,
  halloween: Ghost,
  anniversary: Cake,
};

export function SeasonTag() {
  const season = useSeason();
  if (!season) return null;
  const Icon = icons[season.theme];
  return (
    <p className="mt-1 mb-4 flex w-fit items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 font-semibold text-accent text-sm">
      <Icon aria-hidden="true" size={16} className="shrink-0" />
      {season.name}
      {season.last && ` until ${formatShortDay(season.last)}`}
    </p>
  );
}
