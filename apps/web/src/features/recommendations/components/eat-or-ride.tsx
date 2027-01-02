import { type Appetite, formatParisTime } from "@planner/planning-engine";
import { ArrowLeftRight, FerrisWheel, Flag, Sparkles, Utensils } from "lucide-react";
import { formatPrice } from "@/features/day-plan/utils/meal-cost.ts";
import { ShowIcon } from "@/features/entertainment/components/show-icon.ts";
import { CardFooterButton } from "@/shared/components/ui/button.tsx";
import type { Decision } from "../utils/whats-next.ts";

const performanceWords = {
  show: { icon: ShowIcon, offer: "See a show instead" },
  parade: { icon: Flag, offer: "See the parade instead" },
  fireworks: { icon: Sparkles, offer: "See the fireworks instead" },
};

function wordsFor(decision: Decision) {
  switch (decision.kind) {
    case "meal": {
      const { name, adultPriceFrom: from } = decision.restaurant;
      return {
        appetite: "hungry",
        icon: Utensils,
        offer: "Hungry? Eat instead",
        name,
        figure: from === null ? null : `${formatPrice({ from, to: from })}+`,
        unit: "per adult",
      } as const;
    }
    case "activity": {
      const { activity, waitMinutes } = decision.ranked[0];
      return {
        appetite: "not-hungry",
        icon: FerrisWheel,
        offer: "Not hungry? Ride instead",
        name: activity.name,
        figure: waitMinutes === null ? null : `${waitMinutes} min`,
        unit: "queue",
      } as const;
    }
    case "performance": {
      const { kind, name, startsAt } = decision.performance;
      const { icon, offer } = performanceWords[kind];
      return {
        appetite: "not-hungry",
        icon,
        offer: `Not hungry? ${offer}`,
        name,
        figure: formatParisTime(startsAt),
        unit: "start",
      } as const;
    }
    default:
      return null;
  }
}

/** At mealtimes, one tap between a place to eat and something to do. */
export function EatOrRide({
  instead,
  onSay,
}: {
  instead: Decision;
  onSay: (appetite: Appetite) => void;
}) {
  const words = wordsFor(instead);
  if (!words) return null;
  const { appetite, icon: Icon, offer, name, figure, unit } = words;
  return (
    <CardFooterButton onPress={() => onSay(appetite)}>
      <span className="grid size-[44px] shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
        <Icon aria-hidden="true" size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-muted text-sm">{offer}</span>{" "}
        <span className="wrap-anywhere block font-bold leading-tight">{name}</span>
      </span>{" "}
      {figure && (
        <span className="shrink-0 font-semibold text-sm tabular-nums">
          {figure} <span className="sr-only">{unit}</span>
        </span>
      )}
      <ArrowLeftRight aria-hidden="true" size={20} className="shrink-0 text-accent" />
    </CardFooterButton>
  );
}
