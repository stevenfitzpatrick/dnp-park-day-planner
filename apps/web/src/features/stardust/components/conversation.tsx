import type { StardustMessage } from "@planner/stardust";
import { MessageScroller } from "@shadcn/react/message-scroller";
import { ArrowDown, Check, LoaderCircle, RotateCw, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { CardButton, QuickReply } from "@/shared/components/ui/chat-controls.tsx";
import type { Problem } from "../state/chat.ts";
import { type Reply, readReply } from "../utils/read-reply.ts";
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
  const isWaitingForAnswer = last?.role === "user";
  const read = (message: StardustMessage, index: number) =>
    readReply(message, messages.slice(0, index));
  const lastReply = last?.role === "assistant" ? read(last, messages.length - 1) : null;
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
                    <Answer
                      reply={read(message, index)}
                      endedBy={message.metadata?.endedBy}
                      isBusy={isBusy && isLast}
                      isLast={isLast}
                      problem={isLast ? problem : null}
                      hasSignal={hasSignal}
                      {...actions}
                    />
                  )}
                </MessageScroller.Item>
              );
            })}
            {isWaitingForAnswer && (isBusy || problem) && (
              <MessageScroller.Item messageId="waiting" className="shrink-0">
                {problem ? <WentWrong problem={problem} {...actions} /> : <Looking />}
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
        {isBusy
          ? "Stardust is thinking"
          : lastReply?.isSupported && !problem
            ? `Stardust: ${lastReply.text}`
            : ""}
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

const finished = new Set(["stop", "length"]);

function Answer({
  reply: { text, ideas, choices, lookedAt, isSupported },
  endedBy,
  isBusy,
  isLast,
  problem,
  hasSignal,
  ...actions
}: Actions & {
  reply: Reply;
  endedBy: string | undefined;
  isBusy: boolean;
  isLast: boolean;
  problem: Problem | null;
  hasSignal: boolean;
}) {
  const isStopped = !isBusy && !problem && endedBy === "started";
  const isUnusable =
    !isSupported || (!isBusy && !isStopped && (!text || !finished.has(endedBy ?? "")));
  if (problem || isUnusable)
    return <WentWrong problem={problem ?? "failed"} {...actions} canRetry={isLast} />;
  return (
    <div className="space-y-3">
      {text && lookedAt.length > 0 ? (
        <p className="flex items-start gap-2 text-muted text-sm">
          <Check aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
          {lookedAt.join(" · ")}
        </p>
      ) : (
        isBusy && !text && <Looking />
      )}
      {text && (
        <p className="wrap-anywhere whitespace-pre-line text-pretty leading-relaxed">{text}</p>
      )}
      {!isBusy && ideas.map((idea) => <IdeaCard key={idea.id} idea={idea} />)}
      {!isBusy && isLast && choices.length > 0 && (
        <div className="message-in flex flex-wrap gap-2">
          {choices.map((choice) => (
            <QuickReply
              key={choice}
              look="pill"
              disabled={!hasSignal}
              onPress={() => actions.onAsk(choice)}
            >
              {choice}
            </QuickReply>
          ))}
        </div>
      )}
      {isStopped && (
        <>
          <p className="text-muted text-sm">Stopped.</p>
          {isLast && <TryAgain onPress={actions.onRetry} />}
        </>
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
