import { Keyboard, Square } from "lucide-react";
import { useState } from "react";
import { useWideScreen } from "../state/wide-screen.ts";
import { BottomSheet, Button, FullScreen, TalkButton, TallDialog } from "../ui/controls.tsx";
import { AskBox, Busy, Conversation, NotSent, Offered, SheetFoot } from "./conversation.tsx";
import { type Helper, openQuestionIn, textOf, useHelper } from "./helper.ts";
import { HelperStar } from "./star.tsx";
import { useVoice, voice } from "./voice.ts";

const phrases = [
  "The kids are tired. Something gentle and indoors?",
  "Where can we eat now?",
  "What shows are on later?",
];

/** Look 3: one button on every page to talk to it, with everything said kept as text. */
export function TalkToIt() {
  const helper = useHelper();
  const [view, setView] = useState<"closed" | "talking" | "text">("closed");
  const Sheet = useWideScreen() ? TallDialog : BottomSheet;
  const close = () => {
    voice.stop();
    setView("closed");
  };
  return (
    <>
      <TalkButton
        onPress={() => {
          setView("talking");
          voice.listen(helper.ask);
        }}
      />
      <FullScreen
        title="Talk to your day helper"
        open={view === "talking"}
        onOpenChange={(open) => !open && close()}
        start={
          <Button
            variant="onNight"
            onClick={() => {
              voice.stop();
              setView("text");
            }}
          >
            <Keyboard aria-hidden="true" size={20} /> Type instead
          </Button>
        }
      >
        <Talking helper={helper} />
      </FullScreen>
      <Sheet
        title={helper.messages.length > 0 ? "What we talked about" : "Your day helper"}
        intro=""
        open={view === "text"}
        onOpenChange={(open) => !open && close()}
      >
        <Conversation helper={helper} canFollowUp={false} />
        <SheetFoot>
          <AskBox helper={helper} label="Type, or tap to talk" />
        </SheetFoot>
      </Sheet>
    </>
  );
}

function Talking({ helper }: { helper: Helper }) {
  const { phase, words, problem } = useVoice();
  const { messages, isBusy, error } = helper;
  const asked = messages.findLast(({ role }) => role === "user");
  const last = messages.at(-1);
  const answer = last?.role === "assistant" ? last : null;
  const offer = answer?.parts.findLast((part) => part.type === "tool-addToDay");
  const spoken = answer?.parts.findLast((part) => part.type === "text")?.text;
  const asking = openQuestionIn(answer ?? undefined);
  const isAnswering = phase !== "listening" && (spoken || asking || error);
  const orbPhase = isBusy ? "thinking" : phase;

  if (isAnswering)
    return (
      <div className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col gap-4 px-card pt-6 pb-8">
        <div className="mt-auto flex items-center gap-4">
          <span className="orb size-[56px]" data-phase={orbPhase}>
            <HelperStar size={24} />
          </span>
          <p className="min-w-0 flex-1 text-white/85">You said: {textOf(asked)}</p>
        </div>
        <div aria-live="polite" className="font-bold text-2xl leading-snug">
          {spoken}
          {asking && <p>{asking.question}</p>}
        </div>
        {asking && (
          <div className="flex flex-wrap gap-2">
            {asking.choices.map((choice) => (
              <Button
                key={choice}
                variant="onNight"
                onClick={() => helper.choose(asking.part, choice)}
              >
                {choice}
              </Button>
            ))}
          </div>
        )}
        {error && <NotSent onRetry={helper.retry} />}
        {offer?.type === "tool-addToDay" && (
          <div className="text-ink">
            <Offered part={offer} helper={helper} />
          </div>
        )}
        {offer?.type === "tool-addToDay" && helper.isWaiting(offer) && (
          <p className="text-center text-sm text-white/85">
            Tap to add it. Talking never changes your day.
          </p>
        )}
        <div className="mt-auto flex justify-center pt-6">
          <TalkAgain helper={helper} isSpeaking={phase === "speaking"} />
        </div>
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-[34rem] flex-1 flex-col items-center gap-6 px-card pb-8 text-center">
      <span className="orb my-auto size-[168px]" data-phase={orbPhase}>
        <HelperStar size={72} />
      </span>
      <p
        aria-live="polite"
        className="min-h-[4.5rem] text-balance font-bold text-3xl leading-tight"
      >
        {isBusy ? textOf(asked) : words || (phase === "listening" ? "What would you like?" : "")}
      </p>
      <div role="status" className="min-h-[44px] text-white/85">
        {isBusy ? (
          <Busy>Checking live park times and your day</Busy>
        ) : (
          (problem ?? (phase === "listening" ? "Listening" : "Tap to talk, or pick one below."))
        )}
      </div>
      {!isBusy && !words && (
        <ul className="flex flex-wrap justify-center gap-2">
          {phrases.map((phrase) => (
            <li key={phrase}>
              <Button variant="onNight" onClick={() => helper.ask(phrase)}>
                {phrase}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <TalkAgain helper={helper} isSpeaking={false} />
    </div>
  );
}

function TalkAgain({ helper, isSpeaking }: { helper: Helper; isSpeaking: boolean }) {
  const { phase } = useVoice();
  if (helper.isBusy || isSpeaking || phase === "listening")
    return (
      <Button
        variant="onNight"
        onClick={() => {
          helper.stop();
          voice.stop();
        }}
      >
        <Square aria-hidden="true" size={18} /> {isSpeaking ? "Stop talking" : "Stop"}
      </Button>
    );
  return (
    <Button variant="onNight" onClick={() => voice.listen(helper.ask)}>
      Tap to talk
    </Button>
  );
}
