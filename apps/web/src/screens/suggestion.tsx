import { formatParisTime, minutesBetween } from "@planner/planning-engine";
import { CalendarPlus, Check, type LucideIcon, MapPin, RefreshCw, Ruler } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { rideFacts } from "../data/ride-facts.ts";
import { ridePlaces } from "../data/ride-places.ts";
import { showFacts } from "../data/show-facts.ts";
import { formatPrice } from "../state/meal-cost.ts";
import { useMenus } from "../state/menus.ts";
import type { Addable, When } from "../state/my-day.ts";
import { waitLength } from "../state/queues.ts";
import { areaName, type WhatsNext } from "../state/whats-next.ts";
import { Button } from "../ui/controls.tsx";
import { AddSuggested } from "./day-adding.tsx";
import { waitColours } from "./wait.tsx";

export function Suggestion({
  next: { result, body, id },
  onSomethingElse,
  onAdded,
}: {
  next: WhatsNext;
  onSomethingElse: () => void;
  onAdded: () => void;
}) {
  const { decision } = result;
  const adding = addingFor(decision);
  return (
    <>
      <div className="flex min-h-[5.5rem] min-w-0 items-start gap-4 desk:min-h-[4rem] desk:items-center">
        <div className="min-w-0 flex-1 space-y-2">
          <p>{body}</p>
          <Whereabouts decision={decision} />
        </div>
        <Figure result={result} />
      </div>
      <div className="flex flex-wrap content-center items-center gap-2 empty:hidden *:flex-1">
        {adding && (
          <AddSuggested {...adding} onAdded={onAdded}>
            <adding.icon aria-hidden="true" size={20} className="shrink-0" /> {adding.words}
          </AddSuggested>
        )}
        {id && (
          <Button onClick={onSomethingElse}>
            <RefreshCw aria-hidden="true" size={20} className="shrink-0" /> Something else
          </Button>
        )}
        {decision.kind === "need-height" && (
          <Link
            viewTransition
            to="/trip#people"
            className="rounded-lg py-2 font-semibold text-accent underline underline-offset-4"
          >
            Add heights on the Trip screen
          </Link>
        )}
      </div>
    </>
  );
}

/** What to do first once the parks open again. */
export function FirstRide({ next }: { next: WhatsNext | null }) {
  if (next?.result.decision.kind !== "parks-closed") return null;
  const { firstRide } = next.result.decision;
  if (!firstRide) return null;
  return (
    <div className="space-y-2 border-line border-b pb-3">
      <h3 className="font-bold text-xl">{next.headline}</h3>
      <p>{next.body}</p>
      <RidePlace id={firstRide.id} />
    </div>
  );
}

type Decision = WhatsNext["result"]["decision"];

type Adding = { thing: Addable; when: When; words: string; icon: LucideIcon };

function addingFor(decision: Decision): Adding | null {
  switch (decision.kind) {
    case "activity": {
      const { id, name } = decision.ranked[0].activity;
      const thing: Addable = { kind: "ride", placeId: id, name };
      return { thing, when: "now", words: "Been on it", icon: Check };
    }
    case "meal": {
      const { id, name } = decision.restaurant;
      const thing: Addable = { kind: "meal", placeId: id, name };
      return { thing, when: "now", words: "We ate here", icon: Check };
    }
    case "performance": {
      const { id, name, startsAt } = decision.performance;
      const thing: Addable = { kind: "show", placeId: id.split(" ")[0] ?? id, name };
      return { thing, when: { startsAt }, words: "Add to your day", icon: CalendarPlus };
    }
    default:
      return null;
  }
}

function Whereabouts({ decision }: { decision: Decision }) {
  switch (decision.kind) {
    case "activity":
      return <RidePlace id={decision.ranked[0].activity.id} />;
    case "waits-unknown":
      return decision.options[0] ? <RidePlace id={decision.options[0].activity.id} /> : null;
    case "performance": {
      const { id, parkId } = decision.performance;
      const venue = showFacts(id.split(" ")[0] ?? "")?.venue ?? areaName(parkId);
      return venue ? <Place>{venue}</Place> : null;
    }
    case "meal":
      return <MealPlace restaurant={decision.restaurant} />;
    default:
      return null;
  }
}

const Place = ({ children }: { children: ReactNode }) => (
  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted text-sm">
    <span className="flex items-center gap-1.5">
      <MapPin aria-hidden="true" size={16} className="shrink-0" />
      {children}
    </span>
  </p>
);

function RidePlace({ id }: { id: string }) {
  const minimum = rideFacts.get(id)?.minHeightCm;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <Place>{areaName(ridePlaces.get(id)?.areaId ?? null)}</Place>
      {typeof minimum === "number" && (
        <p className="flex items-center gap-1.5 text-muted text-sm">
          <Ruler aria-hidden="true" size={16} className="shrink-0" />
          {minimum} cm or taller
        </p>
      )}
    </div>
  );
}

function MealPlace({
  restaurant: { id, name, areaId, parkId },
}: {
  restaurant: Extract<Decision, { kind: "meal" }>["restaurant"];
}) {
  const { menus } = useMenus();
  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <Place>{areaName(areaId ?? parkId)}</Place>
      {menus && <menus.MealMenu id={id} name={name} />}
    </div>
  );
}

const calm = "bg-accent/10 text-accent";

function Figure({ result: { decision, evaluatedAt, freshness } }: Pick<WhatsNext, "result">) {
  switch (decision.kind) {
    case "activity": {
      const { waitMinutes } = decision.ranked[0];
      if (waitMinutes === null) return null;
      const isStale = freshness.waits === "stale";
      const checkedAt = minutesBefore(evaluatedAt, freshness.waitsAgeMinutes ?? 0);
      return (
        <FigureBox
          colours={waitColours[waitLength(waitMinutes)]}
          {...(waitMinutes === 0
            ? { value: "No queue", caption: isStale ? `at ${checkedAt}` : "right now" }
            : {
                value: waitMinutes,
                unit: "min",
                caption: isStale ? `queue at ${checkedAt}` : "queue now",
              })}
        />
      );
    }
    case "performance":
      return (
        <FigureBox
          colours={calm}
          value={minutesBetween(evaluatedAt, decision.performance.startsAt)}
          unit="min"
          caption="to go"
        />
      );
    case "meal": {
      const { adultPriceFrom: from } = decision.restaurant;
      return from === null ? null : (
        <FigureBox
          colours={calm}
          value={`${formatPrice({ from, to: from })}+`}
          caption="per adult"
        />
      );
    }
    case "head-to-booking":
      return (
        <FigureBox
          colours={calm}
          value={formatParisTime(decision.route.commitment.startsAt)}
          caption="starts"
        />
      );
    default:
      return null;
  }
}

const minutesBefore = (instant: string, minutes: number) =>
  formatParisTime(new Date(Date.parse(instant) - minutes * 60_000).toISOString());

function FigureBox({
  colours,
  value,
  unit,
  caption,
}: {
  colours: string;
  value: ReactNode;
  unit?: string;
  caption: string;
}) {
  return (
    <p className={`max-w-32 shrink-0 rounded-2xl px-3 py-2 text-center font-bold ${colours}`}>
      <span className="block whitespace-nowrap text-2xl tabular-nums leading-tight">
        {value}
        {unit && <span className="text-base"> {unit}</span>}
      </span>{" "}
      <span className="block text-sm leading-tight">{caption}</span>
    </p>
  );
}
