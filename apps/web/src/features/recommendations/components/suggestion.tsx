import {
  type Commitment,
  formatParisTime,
  minutesBetween,
  parisDate,
} from "@planner/planning-engine";
import { CalendarCheck, Check, MapPin, Play, RefreshCw, Repeat, Ruler } from "lucide-react";
import { type ComponentType, lazy, type ReactNode, Suspense } from "react";
import { Link } from "react-router";
import {
  AddSuggested,
  type Asked,
  finishBooking,
  goAgain,
  markDone,
} from "@/features/day-plan/components/day-adding.tsx";
import { useDayPlan } from "@/features/day-plan/components/day-items.tsx";
import { formatPrice } from "@/features/day-plan/utils/meal-cost.ts";
import { useMenus } from "@/features/dining/hooks/use-menus.ts";
import { showFacts } from "@/features/entertainment/data/show-facts.ts";
import { waitColours } from "@/features/rides/components/wait.tsx";
import { rideFacts } from "@/services/themeparks/catalog/ride-facts.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import { waitLength } from "@/services/themeparks/queues.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { areaName, type WhatsNext } from "../utils/whats-next.ts";

export function Suggestion({
  next: { result, body, id, dayItemId },
  onSkip,
  onMoved,
}: {
  next: WhatsNext;
  onSkip: () => void;
  /** After a tap that changes the answer. */
  onMoved: () => void;
}) {
  const { decision, stage } = result;
  const plan = stage === "suggestion" ? planFor(result) : null;
  return (
    <>
      <div className="flex min-h-[5.5rem] min-w-0 items-start gap-4 desk:min-h-[4rem] desk:items-center">
        <div className="min-w-0 flex-1 space-y-2">
          {stage !== "suggestion" && <InPlanTag stage={stage} />}
          <p>{body}</p>
          <Whereabouts decision={decision} />
        </div>
        <Figure result={result} />
      </div>
      <div className="flex flex-wrap content-center items-center gap-2 empty:hidden *:flex-auto">
        {plan && (
          <AddSuggested {...plan} onAdded={onMoved}>
            <Check aria-hidden="true" size={20} className="shrink-0" /> Let's go
          </AddSuggested>
        )}
        {dayItemId && decision.kind !== "head-to-booking" && (
          <DoneButtons itemId={dayItemId} onDone={onMoved} />
        )}
        {((id && stage === "suggestion") || stage === "next-stop") && (
          <Button onClick={onSkip}>
            <RefreshCw aria-hidden="true" size={20} className="shrink-0" /> Other ideas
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

const tags = {
  "next-stop": { words: "In your day", icon: CalendarCheck, colours: "bg-good-soft text-good" },
  "under-way": { words: "On now", icon: Play, colours: "bg-sun text-on-sun" },
};

function InPlanTag({ stage }: { stage: keyof typeof tags }) {
  const { words, icon: Icon, colours } = tags[stage];
  return (
    <p
      className={`flex w-fit items-center gap-1.5 rounded-full px-3 py-1 font-semibold text-sm ${colours}`}
    >
      <Icon
        aria-hidden="true"
        size={16}
        className={`shrink-0 ${stage === "under-way" ? "fill-current" : ""}`}
      />{" "}
      {words}
    </p>
  );
}

function DoneButtons({ itemId, onDone }: { itemId: string; onDone: () => void }) {
  const item = useDayPlan(useToday()).ahead.find(({ id }) => id === itemId);
  if (!item) return null;
  const { entry, booking } = item;
  return (
    <>
      <Button
        variant="primary"
        onClick={() => {
          if (entry) markDone(entry);
          else finishBooking(booking);
          onDone();
        }}
      >
        <Check aria-hidden="true" size={20} className="shrink-0" /> Done
      </Button>
      {entry?.kind === "ride" && (
        <Button
          onClick={() => {
            goAgain(entry);
            onDone();
          }}
        >
          <Repeat aria-hidden="true" size={20} className="shrink-0" /> Going again
        </Button>
      )}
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

function planFor({
  decision,
  evaluatedAt,
}: WhatsNext["result"]): Pick<Asked, "thing" | "when"> | null {
  const when = { someTimeOn: parisDate(evaluatedAt) };
  switch (decision.kind) {
    case "activity": {
      const { id, name } = decision.ranked[0].activity;
      return { thing: { kind: "ride", placeId: id, name }, when };
    }
    case "meal": {
      const { id, name } = decision.restaurant;
      return { thing: { kind: "meal", placeId: id, name }, when };
    }
    case "performance": {
      const { id, name, startsAt } = decision.performance;
      return { thing: { kind: "show", placeId: id.split(" ")[0] ?? id, name }, when: { startsAt } };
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
    case "head-to-booking":
      return <CommitmentPlace commitment={decision.route.commitment} />;
    case "under-way":
      return <CommitmentPlace commitment={decision.commitment} />;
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

function CommitmentPlace({ commitment: { placeId, areaId } }: { commitment: Commitment }) {
  const venue = showFacts(placeId)?.venue ?? areaName(areaId);
  return venue ? <Place>{venue}</Place> : null;
}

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

const MealMenu = lazy<ComponentType<{ id: string; name: string }>>(async () => ({
  default: await import("@/features/dining/components/meal-menu.tsx")
    .then(({ MealMenu }) => MealMenu)
    .catch(() => () => null),
}));

function MealPlace({
  restaurant: { id, name, areaId, parkId },
}: {
  restaurant: Extract<Decision, { kind: "meal" }>["restaurant"];
}) {
  const { menus } = useMenus();
  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <Place>{areaName(areaId ?? parkId)}</Place>
      {menus && (
        <Suspense fallback={null}>
          <MealMenu id={id} name={name} />
        </Suspense>
      )}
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
          value={minutesBetween(evaluatedAt, decision.route.commitment.startsAt)}
          unit="min"
          caption="to go"
        />
      );
    case "under-way":
      return (
        <FigureBox
          colours="bg-good-soft text-good"
          {...(decision.startedMinutesAgo === 0
            ? { value: "Now", caption: "starting" }
            : { value: decision.startedMinutesAgo, unit: "min", caption: "in" })}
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
