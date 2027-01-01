import { formatParisTime, parisDate } from "@planner/planning-engine";
import { Button } from "@ui-sdk/react/button";
import { Check, FerrisWheel, Plus, Utensils } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { myDay, newEntry } from "@/features/day-plan/state/my-day.ts";
import { useTrips } from "@/features/trips/state/trip-context.tsx";
import { currentMinute } from "@/shared/hooks/clock.ts";
import { type Card, type Message, patch, set } from "./store.ts";

/** No clock time outside park hours: "00:10" would read as nonsense. */
export function slotFor(card: Card): string | null {
  const at = new Date(currentMinute() + card.inMinutes * 60_000).toISOString();
  const hour = Number(formatParisTime(at).slice(0, 2));
  return hour >= 9 && hour < 22 ? at : null;
}

const pill =
  "inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 font-semibold active:scale-[0.97]";

export function SuggestionCard({ message, card }: { message: Message; card: Card }) {
  const { store } = useTrips();
  const added = message.added;
  const undo = useRef<HTMLButtonElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) (added ? undo : addButton).current?.focus();
  }, [added]);
  const Icon = card.kind === "ride" ? FerrisWheel : Utensils;
  const add = () => {
    const at = slotFor(card);
    const entry = newEntry(
      { kind: card.kind, placeId: card.placeId, name: card.name },
      at ? { startsAt: at } : { someTimeOn: parisDate(new Date(currentMinute()).toISOString()) },
      new Date(currentMinute()).toISOString(),
      "suggestion",
    );
    const { undoStart } = store.openTripFor(entry.day);
    myDay.save(entry);
    moved.current = true;
    patch(message.id, { added: { entryId: entry.id, at, undoStart } });
  };
  const takeBack = () => {
    if (!added) return;
    myDay.remove(added.entryId);
    added.undoStart?.();
    moved.current = true;
    patch(message.id, { added: undefined });
  };
  return (
    <div className="sd-in space-y-3 rounded-[22px] border border-line bg-surface p-4 text-ink shadow-sm">
      <div className="flex items-start gap-4">
        <span className="grid size-[44px] shrink-0 place-items-center rounded-full bg-paper text-accent">
          <Icon aria-hidden="true" size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-lg leading-snug">{card.name}</p>
          <p className="text-muted text-sm">{card.facts}</p>
        </div>
      </div>
      {added ? (
        <div
          role="status"
          className="flex items-center gap-1 rounded-full bg-good-soft py-1 pr-1 pl-3 text-good"
        >
          <Check aria-hidden="true" size={20} className="shrink-0" />
          <p className="min-w-0 flex-1 pl-1 font-semibold leading-tight">
            Added{added.at && <span className="tabular-nums"> {formatParisTime(added.at)}</span>}
          </p>
          <Link
            to="/today#your-day"
            onClick={() => window.innerWidth < 768 && set({ open: false })}
            className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full px-3 font-semibold underline underline-offset-4"
          >
            See it
          </Link>
          <Button
            ref={undo}
            onClick={takeBack}
            className={`${pill} border border-field bg-surface text-ink`}
          >
            Undo
          </Button>
        </div>
      ) : (
        <Button
          ref={addButton}
          onClick={add}
          className={`${pill} w-full bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent`}
        >
          <Plus aria-hidden="true" size={20} /> Add to day
        </Button>
      )}
    </div>
  );
}
