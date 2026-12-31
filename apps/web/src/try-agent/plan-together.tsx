import { formatParisTime, toMs } from "@planner/planning-engine";
import { Check, Clock, Moon, RotateCcw, Route, Sparkles, Umbrella, X } from "lucide-react";
import { useState } from "react";
import { useDayPlan } from "../screens/day-items.tsx";
import { useToday } from "../state/clock.ts";
import type { DayItem } from "../state/day-plan.ts";
import { useWideScreen } from "../state/wide-screen.ts";
import { Button, Chip, IconButton, SheetOrDialog, WideDialog } from "../ui/controls.tsx";
import { addIdeas } from "./add-ideas.ts";
import { AskBox, Conversation, SheetFoot } from "./conversation.tsx";
import { type Helper, type Idea, ideaIdsOf, ideasIn, useHelper } from "./helper.ts";
import { inShort } from "./idea-card.tsx";
import { voice } from "./voice.ts";

/** Look 4: the day stays in view, and ideas sit in it as dashed rows until someone says yes. */
export function PlanTogether() {
  const [isOpen, setOpen] = useState(false);
  const isWide = useWideScreen();
  const Sheet = isWide ? WideDialog : SheetOrDialog;
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Sparkles aria-hidden="true" size={20} /> Plan it with me
      </Button>
      <Sheet
        title="Plan together"
        intro=""
        open={isOpen}
        onOpenChange={(open) => {
          setOpen(open);
          if (!open) voice.stop();
        }}
      >
        <DayAndChat isWide={isWide} />
      </Sheet>
    </>
  );
}

function useOffer(helper: Helper) {
  const [dropped, setDropped] = useState<string[]>([]);
  const part = helper.messages
    .at(-1)
    ?.parts.findLast((candidate) => candidate.type === "tool-addToDay");
  const isOpen = part?.type === "tool-addToDay" && helper.isWaiting(part);
  const known = ideasIn(helper.messages);
  const ideas = isOpen
    ? ideaIdsOf(part)
        .flatMap((id) => known.get(id) ?? [])
        .filter(({ id }) => !dropped.includes(id))
    : [];
  return {
    ideas,
    drop: (id: string) => {
      setDropped([...dropped, id]);
      if (ideas.length === 1 && isOpen) helper.answer(part, false);
    },
    accept: () => {
      addIdeas(ideas);
      if (isOpen) helper.answer(part, true);
    },
    reset: () => {
      setDropped([]);
      helper.startAgain();
    },
  };
}

function DayAndChat({ isWide }: { isWide: boolean }) {
  const helper = useHelper();
  const { ideas, drop, accept, reset } = useOffer(helper);
  const { ahead } = useDayPlan(useToday());
  const hasStarted = helper.messages.length > 0;
  const next = ahead.find(({ at }) => at !== null);
  return (
    <div
      className={
        isWide
          ? "grid min-h-0 flex-1 grid-cols-2 border-line border-t"
          : "flex min-h-0 flex-1 flex-col"
      }
    >
      <section
        aria-label="Your day"
        className={`px-card pb-3 ${isWide ? "overflow-y-auto border-line border-r pt-5" : "max-h-[45%] shrink-0 overflow-y-auto border-line border-b"}`}
      >
        <div className="flex min-h-[32px] items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-bold text-lg text-title">
            <Route aria-hidden="true" size={20} /> Your day
          </h3>
          {ideas.length > 0 && (
            <span className="rounded-full bg-accent/15 px-3 py-0.5 font-semibold text-accent text-sm">
              {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
            </span>
          )}
        </div>
        <DayWithIdeas items={ahead} ideas={ideas} onDrop={drop} />
      </section>
      <div className="flex min-h-0 flex-1 flex-col bg-paper pt-3">
        {hasStarted ? (
          <Conversation helper={helper} canFollowUp={false} />
        ) : (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-card pt-1">
            <p className="font-semibold text-lg">
              {next?.at ? `You're free until ${formatParisTime(next.at)}. ` : ""}What would you
              like?
            </p>
            <div className="flex flex-wrap gap-2">
              <Chip onPress={() => helper.ask("Fill our evening")}>
                <Moon aria-hidden="true" size={18} /> Fill our evening
              </Chip>
              <Chip onPress={() => helper.ask("Just the next hour")}>
                <Clock aria-hidden="true" size={18} /> Just the next hour
              </Chip>
              <Chip onPress={() => helper.ask("Something gentle and indoors")}>
                <Umbrella aria-hidden="true" size={18} /> Gentle and indoors
              </Chip>
            </div>
          </div>
        )}
        <SheetFoot>
          {ideas.length > 0 && !helper.isBusy && (
            <div className="flex gap-2 *:flex-auto">
              <Button variant="primary" onClick={accept}>
                <Check aria-hidden="true" size={20} />{" "}
                {ideas.length === 1 ? "Add it" : `Add all ${ideas.length}`}
              </Button>
              <Button onClick={reset}>
                <RotateCcw aria-hidden="true" size={18} /> Start again
              </Button>
            </div>
          )}
          <AskBox
            helper={helper}
            label={ideas.length > 0 ? "Change something" : "Tell me about your evening"}
          />
        </SheetFoot>
      </div>
    </div>
  );
}

type Row = {
  id: string;
  at: string | null;
  name: string;
  detail: string | null;
  idea: Idea | null;
};

const byTime = (a: Row, b: Row) => (a.at ? toMs(a.at) : 0) - (b.at ? toMs(b.at) : 0);

function DayWithIdeas({
  items,
  ideas,
  onDrop,
}: {
  items: DayItem[];
  ideas: Idea[];
  onDrop: (id: string) => void;
}) {
  const rows: Row[] = [
    ...items.map(({ id, at, name, booking }) => ({
      id,
      at,
      name,
      detail: booking ? "Booked" : "In your day",
      idea: null,
    })),
    ...ideas.map((idea) => ({
      id: idea.id,
      at: idea.startsAt,
      name: idea.name,
      detail: inShort(idea),
      idea,
    })),
  ].toSorted(byTime);
  if (rows.length === 0) return <p className="py-2 text-muted">Nothing planned yet.</p>;
  return (
    <ul className="grid gap-1">
      {rows.map(({ id, at, name, detail, idea }) => (
        <li
          key={id}
          className={`-mx-3 flex min-h-[56px] items-center gap-3 rounded-2xl border-[1.5px] py-1 pr-1 pl-3 ${idea ? "border-accent border-dashed bg-accent/5" : "border-transparent"}`}
        >
          <span className="w-[3.25rem] shrink-0 font-bold text-lg tabular-nums">
            {at ? <time dateTime={at}>{formatParisTime(at)}</time> : "Next"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="wrap-anywhere block font-semibold leading-snug">{name}</span>{" "}
            <span className="block text-muted text-sm">
              {idea && <span className="sr-only">Idea. </span>}
              {detail}
            </span>
          </span>
          {idea && (
            <IconButton
              label={`Leave out ${name}`}
              variant="onCard"
              onPress={() => onDrop(idea.id)}
            >
              <X aria-hidden="true" size={20} />
            </IconButton>
          )}
        </li>
      ))}
    </ul>
  );
}
