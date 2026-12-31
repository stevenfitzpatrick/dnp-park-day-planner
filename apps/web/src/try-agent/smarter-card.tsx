import { Check, Feather, Plus, SkipForward, Umbrella, Utensils } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button, ChipToggles } from "../ui/controls.tsx";
import { addIdeas } from "./add-ideas.ts";
import { AskBox, Busy, Checked, NotSent } from "./conversation.tsx";
import {
  type Helper,
  ideaIdsOf,
  ideasIn,
  isLookup,
  openQuestionIn,
  textOf,
  useHelper,
} from "./helper.ts";
import { IdeaFigure, IdeaPlace } from "./idea-card.tsx";
import { useLook } from "./settings.ts";
import { HelperStar } from "./star.tsx";

const wishes = [
  { id: "gentle", name: "Gentle", icon: Feather },
  { id: "indoors", name: "Indoors", icon: Umbrella },
  { id: "food", name: "Food", icon: Utensils },
] as const;
type Wish = (typeof wishes)[number]["id"];

const inWords = (chosen: Wish[]) =>
  chosen.includes("food") ? "somewhere to eat" : `something ${chosen.join(" and ")}`;
const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

type SmarterCard = {
  /** Null while the usual suggestion is showing. */
  answer: { label: string; headline: string; card: ReactNode } | null;
  below: ReactNode;
};

/** Look 5: no chat. The suggestion itself changes, and questions are answered inside the card. */
export function useSmarterCard(onMoved: () => void): SmarterCard | null {
  const look = useLook();
  const helper = useHelper();
  const [chosen, setChosen] = useState<Wish[]>([]);
  const [isQuestion, setQuestion] = useState(false);
  if (look !== "5") return null;

  const clear = () => {
    setChosen([]);
    helper.startAgain();
  };
  const choose = (next: Wish[], pressed: Wish | undefined) => {
    const kept =
      pressed === "food"
        ? next.filter((id) => id === "food")
        : next.filter((id) => id !== "food" || !pressed);
    setChosen(kept);
    setQuestion(false);
    if (kept.length === 0) {
      helper.startAgain();
      return;
    }
    if (helper.isBusy) helper.stop();
    helper.ask(capital(inWords(kept)));
    onMoved();
  };
  const ask = (text: string) => {
    setChosen([]);
    setQuestion(true);
    helper.ask(text);
  };
  const { idea, text, offer } = latest(helper);
  const isSearching = !isQuestion && chosen.length > 0 && (helper.isBusy || !text);
  const label = capital(inWords(chosen)).replace("Something ", "");

  const answer =
    isQuestion || chosen.length === 0 || helper.error
      ? null
      : {
          label: isSearching ? "Looking again" : capital(label),
          headline: isSearching
            ? `Finding ${inWords(chosen)}`
            : idea
              ? `Try ${idea.name}`
              : "Nothing suits right now",
          card: isSearching ? (
            <Busy>Checking live queues, the weather and your day</Busy>
          ) : (
            <>
              <div className="flex min-h-[5.5rem] items-start gap-4 desk:min-h-[4rem] desk:items-center">
                <div className="min-w-0 flex-1 space-y-2">
                  <p>{text}</p>
                  {idea && <IdeaPlace idea={idea} />}
                </div>
                {idea && <IdeaFigure idea={idea} />}
              </div>
              {idea && offer && (
                <div className="flex content-center items-center gap-2 *:flex-auto">
                  <Button
                    variant="primary"
                    onClick={() => {
                      addIdeas([idea], { isNextStop: true });
                      clear();
                      onMoved();
                    }}
                  >
                    <Check aria-hidden="true" size={20} className="shrink-0" /> Let's go
                  </Button>
                  <Button onClick={() => helper.answer(offer, false)}>
                    <SkipForward aria-hidden="true" size={20} className="shrink-0" /> Skip
                  </Button>
                </div>
              )}
            </>
          ),
        };

  return {
    answer,
    below: (
      <div className="grid gap-3 border-line border-t pt-4 desk:lg:col-span-2">
        {helper.error && <NotSent onRetry={helper.retry} />}
        {isQuestion && helper.messages.length > 0 && !helper.error && (
          <Answered helper={helper} onAdded={clear} />
        )}
        {answer && <h3 className="font-semibold">Not quite right?</h3>}
        <ChipToggles
          label="What would suit you better?"
          options={wishes}
          selected={chosen}
          onChange={choose}
        />
        <AskBox
          helper={helper}
          label={isQuestion ? "Ask another question" : "Or tell me what you'd like"}
          onAsk={ask}
          startIcon={
            <span className="text-accent">
              <HelperStar />
            </span>
          }
        />
        <p className="text-center text-muted text-xs">
          AI can get things wrong. Times come from live park data.
        </p>
      </div>
    ),
  };
}

function latest({ messages, isWaiting }: Helper) {
  const last = messages.at(-1);
  const parts = last?.role === "assistant" ? last.parts : [];
  const part = parts.findLast((candidate) => candidate.type === "tool-addToDay");
  const offer = part?.type === "tool-addToDay" && isWaiting(part) ? part : null;
  const ids = offer ? ideaIdsOf(offer) : [];
  const known = ideasIn(messages);
  const ideas = ids.flatMap((id) => known.get(id) ?? []);
  const words = parts.findLast((candidate) => candidate.type === "text");
  return {
    offer,
    idea: ideas[0] ?? null,
    ideas,
    text: words?.type === "text" ? words.text : null,
  };
}

function Answered({ helper, onAdded }: { helper: Helper; onAdded: () => void }) {
  const asked = helper.messages.findLast(({ role }) => role === "user");
  const { text, ideas } = latest(helper);
  const last = helper.messages.at(-1);
  const asking = openQuestionIn(last);
  const lookup = last?.parts.findLast(isLookup);
  return (
    <div aria-live="polite" className="space-y-2.5">
      <p className="text-muted text-sm">You asked: {textOf(asked)}</p>
      {lookup && <Checked part={lookup} />}
      {text && <p>{text}</p>}
      {!text && !asking && !lookup && <Busy>Thinking</Busy>}
      {asking && (
        <>
          <p>{asking.question}</p>
          <div className="flex flex-wrap gap-2">
            {asking.choices.map((choice) => (
              <Button key={choice} onClick={() => helper.choose(asking.part, choice)}>
                {choice}
              </Button>
            ))}
          </div>
        </>
      )}
      {!helper.isBusy && ideas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {ideas.map((idea) => (
            <Button
              key={idea.id}
              onClick={() => {
                addIdeas([idea], { isNextStop: ideas.length === 1 });
                if (ideas.length === 1) onAdded();
              }}
            >
              <Plus aria-hidden="true" size={18} className="shrink-0" /> Add {idea.name}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
