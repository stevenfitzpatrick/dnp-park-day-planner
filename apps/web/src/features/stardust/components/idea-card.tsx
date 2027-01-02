import { formatParisTime } from "@planner/planning-engine";
import type { Idea } from "@planner/stardust";
import { FerrisWheel, Plus, Utensils } from "lucide-react";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router";
import { useAddFromStardust } from "@/features/day-plan/components/day-adding.tsx";
import { useWishList } from "@/features/day-plan/hooks/use-wish-list.ts";
import { entryMadeBy, myDay, type When } from "@/features/day-plan/state/my-day.ts";
import { wishes } from "@/features/day-plan/state/wishes.ts";
import { ShowIcon } from "@/features/entertainment/components/show-icon.ts";
import { useTrip, useTrips } from "@/features/trips/state/trip-context.tsx";
import { tripCovering } from "@/features/trips/state/trip-store.ts";
import { AddedMark } from "@/shared/components/ui/added-mark.tsx";
import { CardButton } from "@/shared/components/ui/chat-controls.tsx";
import { RoundIcon } from "@/shared/components/ui/round-icon.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { useWideScreen } from "@/shared/hooks/use-wide-screen.ts";
import { stardustPanel } from "../state/panel.ts";

const icons = { ride: FerrisWheel, meal: Utensils, show: ShowIcon };

export function IdeaCard({ idea }: { idea: Idea }) {
  const { kind, placeId, name, where, facts, startsAt } = idea;
  const { entries } = useTrip();
  const today = useToday();
  const isWide = useWideScreen();
  const addToDay = useAddFromStardust();
  const undoAdding = useRef<(() => void) | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const thing = { kind, placeId, name };
  const when: When = startsAt ? { startsAt } : { someTimeOn: today };
  const entry = entryMadeBy(entries, thing, when, today);
  const { state } = useTrips();
  const hope = useWishList(tripCovering(state, today)).find(({ wish }) => wish.rideId === placeId);
  const wish = kind === "ride" && hope?.day === today ? hope.wish : undefined;
  const isPlanned = entry?.status === "planned" || wish !== undefined;
  const add = () => {
    flushSync(() => {
      undoAdding.current = addToDay(thing, when);
    });
    undoButton.current?.focus();
  };
  const takeBack = () => {
    flushSync(() => {
      if (undoAdding.current) undoAdding.current();
      else if (wish) wishes.remove(wish);
      else if (entry) myDay.remove(entry.id);
      undoAdding.current = null;
    });
    addButton.current?.focus();
  };
  return (
    <div className="message-in space-y-3 rounded-[22px] border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-start gap-4">
        <RoundIcon icon={icons[kind]} />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-lg leading-snug">{name}</p>
          <p className="text-muted text-sm first-letter:uppercase">
            {[...facts.slice(0, 3), ...(where ? [where] : [])].join(" · ")}
          </p>
        </div>
      </div>
      {isPlanned ? (
        <div className="flex items-center gap-1 rounded-full bg-good-soft py-1 pr-1 pl-3 text-good">
          <AddedMark size={26} />
          <p role="status" className="min-w-0 flex-1 pl-1 font-semibold leading-tight">
            Added{entry?.at && <span className="tabular-nums"> {formatParisTime(entry.at)}</span>}
          </p>
          <Link
            viewTransition
            to="/today#your-day"
            onClick={() => {
              if (!isWide) stardustPanel.show(false);
            }}
            className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full px-3 font-semibold underline underline-offset-4"
          >
            See it
          </Link>
          <CardButton ref={undoButton} look="outline" onPress={takeBack}>
            Undo
          </CardButton>
        </div>
      ) : (
        <CardButton ref={addButton} look="fill" onPress={add}>
          <Plus aria-hidden="true" size={20} /> Add to day
        </CardButton>
      )}
    </div>
  );
}
