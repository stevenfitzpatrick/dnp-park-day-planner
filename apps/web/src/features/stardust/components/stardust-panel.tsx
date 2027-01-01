import { useChat } from "@ai-sdk/react";
import { LONGEST_QUESTION } from "@planner/stardust";
import { Plus, SquarePen, WifiOff } from "lucide-react";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { SignInWithGoogle } from "@/features/auth/components/account.tsx";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
import { QuickAdd } from "@/features/day-plan/components/quick-add.tsx";
import { IconButton } from "@/shared/components/ui/button.tsx";
import { MessageBox, QuickReply } from "@/shared/components/ui/chat-controls.tsx";
import { SidePanel } from "@/shared/components/ui/side-panel.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { useWideScreen } from "@/shared/hooks/use-wide-screen.ts";
import { lookupsIn, problemIn, startChat, withoutLookups } from "../state/chat.ts";
import { stardustPanel, useStardustOpen } from "../state/panel.ts";
import { Conversation } from "./conversation.tsx";
import { Lookups } from "./lookups.tsx";
import { openStardustId } from "./open-stardust.tsx";
import { StardustIcon } from "./stardust-icon.tsx";

const starters = ["What should we do next?", "Where shall we eat?", "What if it rains?"];

const subscribeToSignal = (listener: () => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};
const useHasSignal = () => useSyncExternalStore(subscribeToSignal, () => navigator.onLine);

export function StardustPanel() {
  const { account } = useRememberedAccount();
  return account ? <Chatting key={account.email} /> : <SignedOut />;
}

function Frame({ actions = null, children }: { actions?: ReactNode; children: ReactNode }) {
  const isWide = useWideScreen();
  return (
    <SidePanel
      title="Stardust"
      isWide={isWide}
      openedBy={openStardustId(isWide)}
      open={useStardustOpen()}
      onOpenChange={stardustPanel.show}
      actions={actions}
    >
      {children}
    </SidePanel>
  );
}

const Greeting = () => (
  <h3 className="text-balance font-menu-title font-semibold text-3xl text-title leading-tight">
    Where shall the day go?
  </h3>
);

function SignedOut() {
  return (
    <Frame>
      <div className="min-h-0 flex-1 overflow-y-auto px-card">
        <div className="flex min-h-full flex-col justify-center gap-5 py-4">
          <Greeting />
          <p>Sign in to ask Stardust about your day. It’s only for people who have been invited.</p>
          <SignInWithGoogle />
        </div>
      </div>
      <Bottom>
        <div className="flex items-center gap-1 text-muted">
          <AddToDay /> Add to your day without signing in
        </div>
      </Bottom>
    </Frame>
  );
}

const Bottom = ({ children }: { children: ReactNode }) => (
  <div className="space-y-2 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
    {children}
  </div>
);

function AddToDay() {
  const today = useToday();
  const [isAdding, setAdding] = useState(false);
  return (
    <>
      <IconButton label="Add to your day" variant="onCard" onPress={() => setAdding(true)}>
        <Plus aria-hidden="true" size={24} />
      </IconButton>
      <QuickAdd day={today} open={isAdding} onOpenChange={setAdding} />
    </>
  );
}

/** The chat lives as long as this does: from page to page, until a reload or signing out. */
function Chatting() {
  const [ownChat] = useState(() => startChat());
  const chat = useChat({ chat: ownChat, throttle: 50 });
  const { messages, status, error, sendMessage, setMessages, addToolOutput, clearError } = chat;
  const hasSignal = useHasSignal();
  const lookups = status === "ready" ? lookupsIn(messages) : [];
  const isBusy = status === "submitted" || status === "streaming" || lookups.length > 0;
  const ask = (text: string) => {
    if (isBusy || !hasSignal) return;
    clearError();
    void sendMessage({ text });
  };
  const stop = () => {
    void chat.stop();
    if (lookups.length > 0) setMessages(withoutLookups);
  };
  const startAgain = () => {
    stop();
    clearError();
    setMessages([]);
  };
  return (
    <>
      <Frame
        actions={
          messages.length > 0 && (
            <IconButton label="New chat" variant="onCard" onPress={startAgain}>
              <SquarePen aria-hidden="true" size={20} />
            </IconButton>
          )
        }
      >
        {messages.length === 0 ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-card">
            <div className="flex min-h-full flex-col justify-center gap-5 py-4">
              <Greeting />
              <div className="grid gap-1">
                {starters.map((question) => (
                  <QuickReply
                    key={question}
                    look="row"
                    disabled={!hasSignal}
                    onPress={() => ask(question)}
                  >
                    <span className="text-accent">
                      <StardustIcon size={18} />
                    </span>
                    {question}
                  </QuickReply>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <Conversation
            messages={messages}
            isBusy={isBusy}
            problem={error ? problemIn(error) : null}
            hasSignal={hasSignal}
            onAsk={ask}
            onRetry={() => {
              clearError();
              void chat.regenerate();
            }}
            onStartAgain={startAgain}
          />
        )}
        <Bottom>
          {!hasSignal && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-2xl bg-warn-soft px-3 py-2 text-sm text-warn"
            >
              <WifiOff aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
              No signal. Your day still works. Stardust will be back with your connection.
            </p>
          )}
          <MessageBox
            label="Message Stardust"
            placeholder="Ask Stardust"
            maxLength={LONGEST_QUESTION}
            isBusy={isBusy}
            disabled={!hasSignal}
            before={<AddToDay />}
            onSend={ask}
            onStop={stop}
          />
        </Bottom>
      </Frame>
      {lookups.length > 0 && <Lookups lookups={lookups} onFound={addToolOutput} />}
    </>
  );
}
