import {
  Check,
  Hourglass,
  LoaderCircle,
  RefreshCw,
  Route,
  Umbrella,
  Utensils,
  WifiOff,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button, Chip, Composer, TraceFold } from "../ui/controls.tsx";
import { addIdeas, useIsInDay } from "./add-ideas.ts";
import { Bubble, Message, MessageList } from "./chat-parts.tsx";
import {
  type AddPart,
  foundIn,
  type Helper,
  type HelperMessage,
  type Idea,
  ideaIdsOf,
  ideasIn,
  isLookup,
  openQuestionIn,
  type Part,
  questionOf,
} from "./helper.ts";
import { IdeaCard, IdeaList, inShort } from "./idea-card.tsx";
import { useLook } from "./settings.ts";
import { useVoice, voice } from "./voice.ts";

const starters = [
  { words: "Something gentle indoors", icon: Umbrella },
  { words: "Where can we eat now?", icon: Utensils },
  { words: "Plan our evening", icon: Route },
  { words: "What’s worth the queue?", icon: Hourglass },
];

export function Starters({ onAsk }: { onAsk: (words: string) => void }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {starters.map(({ words, icon: Icon }) => (
        <li key={words}>
          <Chip onPress={() => onAsk(words)}>
            <Icon aria-hidden="true" size={18} /> {words}
          </Chip>
        </li>
      ))}
    </ul>
  );
}

export function Busy({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-h-[44px] items-center gap-2 text-muted text-sm">
      <LoaderCircle
        aria-hidden="true"
        size={16}
        className="shrink-0 text-accent motion-safe:animate-spin"
      />
      {children}
    </p>
  );
}

const lookedAt: Partial<Record<Part["type"], string[]>> = {
  "tool-findRides": ["Live queues and which rides are open", "The weather", "What's in your day"],
  "tool-findFood": ["Which restaurants are open now", "Prices, where we have them"],
  "tool-findShows": ["Today's show times", "What's in your day"],
  "tool-planEvening": [
    "Live queues and which rides are open",
    "Today's show times",
    "Which restaurants are open",
    "What's in your day",
  ],
};

export function Checked({ part }: { part: Part }) {
  if (!foundIn(part)) return <Busy>Checking live park times and your day</Busy>;
  return (
    <TraceFold
      title={
        <>
          <Check aria-hidden="true" size={16} className="shrink-0 text-good" />
          {part.type === "tool-findFood"
            ? "Checked what's open now"
            : "Checked live park times and your day"}
        </>
      }
    >
      <ul className="space-y-1">
        {lookedAt[part.type]?.map((words) => (
          <li key={words}>{words}</li>
        ))}
      </ul>
    </TraceFold>
  );
}

export function NotSent({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[20px] bg-bad-soft py-2 pr-2 pl-4 text-bad">
      <p className="flex items-center gap-2 font-semibold">
        <WifiOff aria-hidden="true" size={18} className="shrink-0" /> Not sent. No signal.
      </p>
      <Button onClick={onRetry}>
        <RefreshCw aria-hidden="true" size={18} /> Try again
      </Button>
    </div>
  );
}

const wasSkipped = ({ state }: AddPart, approved: boolean | undefined) =>
  state === "output-denied" || (state === "approval-responded" && approved === false);

export function Offered({ part, helper }: { part: AddPart; helper: Helper }) {
  const inDay = useIsInDay();
  const known = ideasIn(helper.messages);
  const ideas = ideaIdsOf(part).flatMap((id) => known.get(id) ?? []);
  const [only] = ideas;
  const accept = () => {
    addIdeas(
      ideas.filter((idea) => !inDay(idea)),
      { isNextStop: ideas.length === 1 },
    );
    helper.answer(part, true);
  };
  const skip = helper.isWaiting(part) && !helper.isBusy ? () => helper.answer(part, false) : null;
  if (!only) return null;
  const skipped = wasSkipped(part, part.approval?.approved);
  if (ideas.length === 1)
    return <IdeaCard idea={only} wasSkipped={skipped} onAccept={accept} onSkip={skip} />;
  return <Together ideas={ideas} isAdded={ideas.every(inDay)} onAccept={accept} onSkip={skip} />;
}

function Together({
  ideas,
  isAdded,
  onAccept,
  onSkip,
}: {
  ideas: Idea[];
  isAdded: boolean;
  onAccept: () => void;
  onSkip: (() => void) | null;
}) {
  return (
    <div className="grid gap-3">
      <IdeaList ideas={ideas} />
      {!isAdded && (
        <div className="flex gap-2 *:flex-auto">
          <Button variant="primary" onClick={onAccept}>
            <Check aria-hidden="true" size={20} className="shrink-0" /> Add all {ideas.length}
          </Button>
          {onSkip && <Button onClick={onSkip}>No thanks</Button>}
        </div>
      )}
    </div>
  );
}

function MessagePart({ part, helper }: { part: Part; helper: Helper }) {
  const look = useLook();
  if (part.type === "text") return <p>{part.text}</p>;
  if (isLookup(part)) return <Checked part={part} />;
  if (part.type === "tool-addToDay")
    return look === "4" ? null : <Offered part={part} helper={helper} />;
  const asked = questionOf(part);
  if (!asked) return null;
  if (!asked.isOpen) return <p>{asked.question}</p>;
  return (
    <div className="space-y-2.5">
      <p>{asked.question}</p>
      <ul className="flex flex-wrap gap-2">
        {asked.choices.map((choice) => (
          <li key={choice}>
            <Chip onPress={() => helper.choose(asked.part, choice)}>{choice}</Chip>
          </li>
        ))}
      </ul>
    </div>
  );
}

const partKey = (part: Part, index: number) =>
  "toolCallId" in part ? part.toolCallId : `${part.type}-${index}`;

/** The choice they tapped reads as something they said. */
const chosen = ({ parts }: HelperMessage) =>
  parts.flatMap((part) =>
    part.type === "tool-askPace" && part.state === "output-available" ? [part.output] : [],
  )[0];

function HelperMessageView({ message, helper }: { message: HelperMessage; helper: Helper }) {
  const look = useLook();
  const answer = chosen(message);
  const found = message.parts.flatMap((part) => foundIn(part) ?? []).at(-1);
  const isPlan = message.parts.some(({ type }) => type === "tool-planEvening");
  const hasWords = message.parts.some(({ type }) => type === "text");
  return (
    <Message id={message.id} isTheirs={false}>
      {message.parts.map((part, index) => (
        <div key={partKey(part, index)} className="contents">
          <MessagePart part={part} helper={helper} />
          {part.type === "tool-askPace" && answer && (
            <div className="flex justify-end">
              <Bubble>{answer}</Bubble>
            </div>
          )}
        </div>
      ))}
      {look === "2" && !isPlan && hasWords && found && found.ideas.length > 0 && (
        <IdeaList ideas={found.ideas} />
      )}
    </Message>
  );
}

const followUps = ["Something with a shorter queue", "What shows are on?", "Where can we eat?"];

export function Conversation({
  helper,
  canFollowUp = true,
}: {
  helper: Helper;
  canFollowUp?: boolean;
}) {
  const { messages, isBusy, isThinking, error, retry, ask } = helper;
  const last = messages.at(-1);
  const isAsking = openQuestionIn(last) !== null;
  const lastPart = last?.parts.at(-1);
  const isPausing =
    isBusy &&
    !isThinking &&
    (lastPart === undefined ||
      lastPart.type === "step-start" ||
      foundIn(lastPart) !== null ||
      (lastPart.type === "tool-addToDay" && lastPart.state === "output-available"));
  return (
    <MessageList>
      {messages.map((message) =>
        message.role === "user" ? (
          <Message key={message.id} id={message.id} isTheirs>
            {message.parts.map((part) =>
              part.type === "text" ? <Bubble key={part.text}>{part.text}</Bubble> : null,
            )}
          </Message>
        ) : (
          <HelperMessageView key={message.id} message={message} helper={helper} />
        ),
      )}
      {(isThinking || isPausing) && <Busy>Thinking</Busy>}
      {error && <NotSent onRetry={retry} />}
      {canFollowUp && !isBusy && !error && !isAsking && last?.role === "assistant" && (
        <ul className="flex flex-wrap gap-2">
          {followUps.map((words) => (
            <li key={words}>
              <Chip onPress={() => ask(words)}>{words}</Chip>
            </li>
          ))}
        </ul>
      )}
    </MessageList>
  );
}

export function AskBox({
  helper,
  label,
  onAsk = helper.ask,
  draft,
  onDraft,
  startIcon,
}: {
  helper: Helper;
  label: string;
  onAsk?: (text: string) => void;
  draft?: string;
  onDraft?: (text: string) => void;
  startIcon?: ReactNode;
}) {
  const [ownDraft, setOwnDraft] = useState("");
  const { phase, words, problem } = useVoice();
  const isListening = phase === "listening";
  return (
    <div>
      <Composer
        label={label}
        value={isListening ? words : (draft ?? ownDraft)}
        onChange={onDraft ?? setOwnDraft}
        onSend={onAsk}
        isBusy={helper.isBusy}
        onStop={helper.stop}
        isListening={isListening}
        onTalk={() => (isListening ? voice.stop() : voice.listen(onAsk))}
        startIcon={startIcon}
      />
      {problem && (
        <p role="status" className="px-4 pt-1.5 text-muted text-sm">
          {problem}
        </p>
      )}
    </div>
  );
}

export function SheetFoot({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-2 px-4 pt-1 pb-[max(14px,env(safe-area-inset-bottom))]">
      {children}
      <p className="text-center text-muted text-xs">
        AI can get things wrong. Times come from live park data.
      </p>
    </div>
  );
}

export { inShort };
