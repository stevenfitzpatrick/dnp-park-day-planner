import { formatParisTime } from "@planner/planning-engine";
import {
  CalendarCheck,
  Check,
  Clock,
  type LucideIcon,
  MapPin,
  Ruler,
  SkipForward,
  Umbrella,
  Utensils,
} from "lucide-react";
import { waitColours } from "../screens/wait.tsx";
import { formatPrice } from "../state/meal-cost.ts";
import { myDay } from "../state/my-day.ts";
import { waitLength } from "../state/queues.ts";
import { AddToggle, Button } from "../ui/controls.tsx";
import { addIdeas, useIsInDay } from "./add-ideas.ts";
import type { Idea } from "./helper.ts";

const reasonIcons: Record<Idea["reasons"][number]["about"], LucideIcon> = {
  place: Umbrella,
  height: Ruler,
  plan: CalendarCheck,
  time: Clock,
  food: Utensils,
};

const calm = "bg-accent/10 text-accent";

function figureOf({ waitMinutes, startsAt, priceFrom }: Idea) {
  if (waitMinutes === 0)
    return { value: "No queue", caption: "right now", colours: waitColours.short };
  if (waitMinutes !== null)
    return {
      value: `${waitMinutes} min`,
      caption: "queue now",
      colours: waitColours[waitLength(waitMinutes)],
    };
  if (startsAt) return { value: formatParisTime(startsAt), caption: "starts", colours: calm };
  if (priceFrom !== null)
    return {
      value: `${formatPrice({ from: priceFrom, to: priceFrom })}+`,
      caption: "per adult",
      colours: calm,
    };
  return null;
}

export function IdeaFigure({ idea }: { idea: Idea }) {
  const figure = figureOf(idea);
  if (!figure) return null;
  return (
    <p
      className={`max-w-32 shrink-0 rounded-2xl px-3 py-2 text-center font-bold ${figure.colours}`}
    >
      <span className="block whitespace-nowrap text-2xl tabular-nums leading-tight">
        {figure.value}
      </span>{" "}
      <span className="block text-sm leading-tight">{figure.caption}</span>
    </p>
  );
}

export function IdeaPlace({ idea: { area } }: { idea: Idea }) {
  if (!area) return null;
  return (
    <p className="flex items-center gap-1.5 text-muted text-sm">
      <MapPin aria-hidden="true" size={16} className="shrink-0" />
      {area}
    </p>
  );
}

export function IdeaReasons({ idea: { reasons } }: { idea: Idea }) {
  return (
    <ul className="space-y-1.5 text-[0.9375rem]">
      {reasons.map(({ about, words }) => {
        const Icon = reasonIcons[about];
        return (
          <li key={words} className="flex items-start gap-2.5">
            <Icon aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-accent" />
            {words}
          </li>
        );
      })}
    </ul>
  );
}

export function InDayTag() {
  return (
    <p className="flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full bg-good-soft px-3 py-1 font-semibold text-good text-sm">
      <CalendarCheck aria-hidden="true" size={16} className="shrink-0" /> In your day
    </p>
  );
}

export function IdeaCard({
  idea,
  wasSkipped,
  onAccept,
  onSkip,
}: {
  idea: Idea;
  wasSkipped: boolean;
  onAccept: () => void;
  /** Null once the helper has moved on. */
  onSkip: (() => void) | null;
}) {
  const entry = useIsInDay()(idea);
  if (wasSkipped && !entry) return <p className="text-muted text-sm">You skipped {idea.name}.</p>;
  return (
    <section
      aria-label={idea.name}
      className="grid gap-3.5 rounded-[22px] border border-line bg-paper p-4"
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="wrap-anywhere font-bold text-lg leading-snug">{idea.name}</h3>
          <IdeaPlace idea={idea} />
        </div>
        <IdeaFigure idea={idea} />
      </div>
      <IdeaReasons idea={idea} />
      {entry ? (
        <div className="flex min-h-12 items-center justify-between gap-2">
          <InDayTag />
          <Button onClick={() => myDay.remove(entry.id)}>Undo</Button>
        </div>
      ) : (
        <div className="flex gap-2 *:flex-auto">
          <Button variant="primary" onClick={onAccept}>
            <Check aria-hidden="true" size={20} className="shrink-0" /> Let's go
          </Button>
          {onSkip && (
            <Button onClick={onSkip}>
              <SkipForward aria-hidden="true" size={20} className="shrink-0" /> Skip
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

const inShort = ({ kind, waitMinutes, startsAt, reasons, area }: Idea) => {
  const place = reasons.find(({ about }) => about === "place")?.words;
  const start =
    kind === "ride"
      ? waitMinutes === null
        ? "Queue unknown"
        : waitMinutes === 0
          ? "No queue"
          : `${waitMinutes} min queue`
      : startsAt
        ? `Starts at ${formatParisTime(startsAt)}`
        : reasons[0]?.words;
  return [start, kind === "ride" ? place?.toLowerCase() : area].filter(Boolean).join(", ");
};

export function IdeaList({ ideas }: { ideas: Idea[] }) {
  const inDay = useIsInDay();
  return (
    <ul className="divide-y divide-line rounded-[22px] border border-line bg-paper px-4">
      {ideas.map((idea) => {
        const entry = inDay(idea);
        return (
          <li key={idea.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <h3 className="wrap-anywhere font-semibold leading-snug">{idea.name}</h3>
              <p className="text-muted text-sm">{entry ? "In your day" : inShort(idea)}</p>
            </div>
            <AddToggle
              name={idea.name}
              pressed={entry !== undefined}
              onPress={() => {
                if (entry) myDay.remove(entry.id);
                else addIdeas([idea]);
                return true;
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}

export { inShort };
