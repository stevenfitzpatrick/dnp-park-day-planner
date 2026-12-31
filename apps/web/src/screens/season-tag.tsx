import { formatShortDay } from "@planner/planning-engine";
import { Cake, Ghost, type LucideIcon, TreePine } from "lucide-react";
import type { SeasonTheme } from "../data/seasons.ts";
import { useSeason } from "../state/season.ts";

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
    <p
      data-season-tag
      className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 font-semibold text-sm"
    >
      <Icon aria-hidden="true" size={16} className="shrink-0" />
      {season.name}
      {season.last && ` until ${formatShortDay(season.last)}`}
    </p>
  );
}
