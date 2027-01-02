import type { StardustMessage } from "@planner/stardust";
import { MessageScroller } from "@shadcn/react/message-scroller";
import { ArrowDown, Check, LoaderCircle, RotateCw, WifiOff } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { CardButton, QuickReply } from "@/shared/components/ui/chat-controls.tsx";
import { type Answer, answerFrom, spokenStatus } from "../state/answer.ts";
import type { Problem } from "../state/chat.ts";
import { readReply } from "../utils/read-reply.ts";
import { IdeaCard } from "./idea-card.tsx";
import { PlannerAnswer } from "./planner-answer.tsx";

type Actions = { onAsk: (text: string) => void; onRetry: () => void; onStartAgain: () => void };

export function Conversation({
  messages,
  isBusy,
  problem,
  hasSignal,
  ...actions
}: Actions & {
  messages: StardustMessage[];
  isBusy: boolean;
  problem: Problem | null;
  hasSignal: boolean;
}) {
  const last = messages.at(-1);
  const answerAt = (index: number): Answer => {
    const message = messages[index];
    const isLast = index === messages.length - 1;
    const isReply = message?.role === "assistant";
    return answerFrom({
      reply: isReply ? readReply(message, messages.slice(0, index)) : null,
      endedBy: message?.metadata?.endedBy,
      isBusy: isBusy && isLast,
      problem: isLast ? problem : null,
    });
  };
  const latest = last ? answerAt(messages.length - 1) : null;
  return (
    <MessageScroller.Provider scrollPreviousItemPeek={0} scrollMargin={8}>
      <MessageScroller.Root className="relative flex min-h-0 flex-1 flex-col">
        <MessageScroller.Viewport
          aria-label="Conversation"
          className="min-h-0 flex-1 rounded-scroller overscroll-contain px-card data-pending-scroll:invisible"
        >
          <MessageScroller.Content aria-live="off" className="flex min-h-full flex-col gap-4 py-3">
            {messages.map((message, index) => {
              const isLast = message === last;
              return (
                <MessageScroller.Item
                  key={message.id}
                  messageId={message.id}
                  scrollAnchor={message.role === "user"}
                  className="shrink-0"
                >
                  {message.role === "user" ? (
                    <Question message={message} />
                  ) : (
                    <AnswerView
                      answer={answerAt(index)}
                      isLast={isLast}
                      hasSignal={hasSignal}
                      {...actions}
                    />
                  )}
                </MessageScroller.Item>
              );
            })}
            {last?.role === "user" && latest && (
              <MessageScroller.Item messageId="waiting" className="shrink-0">
                <AnswerView answer={latest} isLast hasSignal={hasSignal} {...actions} />
              </MessageScroller.Item>
            )}
          </MessageScroller.Content>
        </MessageScroller.Viewport>
        <MessageScroller.Button
          aria-label="Jump to latest"
          className="absolute bottom-2 left-1/2 grid size-[44px] -translate-x-1/2 place-items-center rounded-full border border-line bg-surface text-ink shadow-lg hover:bg-paper data-[active=false]:invisible"
        >
          <ArrowDown aria-hidden="true" size={20} />
        </MessageScroller.Button>
      </MessageScroller.Root>
      <p role="status" className="sr-only">
        {spokenStatus(latest, isBusy)}
      </p>
    </MessageScroller.Provider>
  );
}

const Question = ({ message: { parts } }: { message: StardustMessage }) => (
  <p className="message-in wrap-anywhere ml-auto w-fit max-w-[85%] whitespace-pre-line rounded-[22px] rounded-br-md bg-accent/12 px-4 py-2.5">
    <span className="sr-only">You: </span>
    {parts.map((part) => (part.type === "text" ? part.text : ""))}
  </p>
);

const Looking = () => (
  <p className="flex min-h-6 items-center gap-2 text-muted text-sm">
    <LoaderCircle aria-hidden="true" size={16} className="shrink-0 motion-safe:animate-spin" />
    Looking at your day…
  </p>
);

type Shown = Actions & { isLast: boolean; hasSignal: boolean };

function AnswerView({ answer, ...shown }: Shown & { answer: Answer }): ReactElement {
  const { isLast, onRetry } = shown;
  switch (answer.state) {
    case "thinking":
    case "writing":
    case "answered":
      return <Said answer={answer} {...shown} />;
    case "stopped":
      return (
        <div className="space-y-3">
          {answer.reply && <Said answer={answer} {...shown} />}
          <p className="text-muted text-sm">Stopped.</p>
          {isLast && <TryAgain onPress={onRetry} />}
        </div>
      );
    case "failed":
      return <WentWrong problem={answer.problem} {...shown} canRetry={isLast} />;
  }
}

function Said({
  answer: { state, reply },
  isLast,
  hasSignal,
  onAsk,
}: Shown & { answer: Exclude<Answer, { state: "failed" }> }) {
  const isGoing = state === "thinking" || state === "writing";
  if (!reply) return <Looking />;
  const { text, ideas, choices, lookedAt } = reply;
  return (
    <div className="space-y-3">
      {text && lookedAt.length > 0 ? (
        <p className="flex items-start gap-2 text-muted text-sm">
          <Check aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
          {lookedAt.join(" · ")}
        </p>
      ) : (
        state === "thinking" && <Looking />
      )}
      {text && (
        <p className="wrap-anywhere whitespace-pre-line text-pretty leading-relaxed">{text}</p>
      )}
      {!isGoing && ideas.map((idea) => <IdeaCard key={idea.id} idea={idea} />)}
      {!isGoing && isLast && choices.length > 0 && (
        <div className="message-in flex flex-wrap gap-2">
          {choices.map((choice) => (
            <QuickReply
              key={choice}
              look="pill"
              disabled={!hasSignal}
              onPress={() => onAsk(choice)}
            >
              {choice}
            </QuickReply>
          ))}
        </div>
      )}
    </div>
  );
}

const TryAgain = ({ onPress }: { onPress: () => void }) => (
  <CardButton look="outline" onPress={onPress}>
    <RotateCw aria-hidden="true" size={18} /> Try again
  </CardButton>
);

const plannerIntro = {
  "not-ready": "I’m not switched on yet, so here’s the planner’s own pick.",
  "too-many-questions":
    "That’s all the questions I can take today. I’ll be back tomorrow, and the planner still works.",
  failed: "I couldn’t answer that properly, so here’s the planner’s own pick for now.",
};

function WentWrong({
  problem,
  canRetry = true,
  onRetry,
  onStartAgain,
}: Actions & { problem: Problem; canRetry?: boolean }): ReactNode {
  switch (problem) {
    case "no-signal":
      return (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-warn">
            <WifiOff aria-hidden="true" size={18} className="shrink-0" /> That didn’t send. No
            signal.
          </p>
          <TryAgain onPress={onRetry} />
        </div>
      );
    case "chat-too-long":
      return (
        <div className="space-y-3">
          <p>This chat has got rather long. Start a new one and ask me again.</p>
          <CardButton look="outline" onPress={onStartAgain}>
            New chat
          </CardButton>
        </div>
      );
    default:
      return (
        <div className="space-y-3">
          <p>{plannerIntro[problem]}</p>
          <PlannerAnswer />
          {problem === "failed" && canRetry && <TryAgain onPress={onRetry} />}
        </div>
      );
  }
}
