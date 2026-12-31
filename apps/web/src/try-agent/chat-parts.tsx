import { MessageScroller } from "@shadcn/react/message-scroller";
import type { ReactNode } from "react";
import { jumpToLatest } from "../ui/controls.tsx";

/* Message, Bubble and Message Scroller from shadcn/ui, in our colours and without its button. */

export function MessageList({ children }: { children: ReactNode }) {
  return (
    <MessageScroller.Provider autoScroll>
      <MessageScroller.Root className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <MessageScroller.Viewport
          aria-label="Your conversation"
          className="size-full min-h-0 min-w-0 overflow-y-auto overscroll-contain outline-offset-[-2px]"
        >
          <MessageScroller.Content className="flex h-max min-h-full flex-col gap-4 px-card pt-1 pb-4">
            {children}
          </MessageScroller.Content>
        </MessageScroller.Viewport>
        <MessageScroller.Button render={jumpToLatest} />
      </MessageScroller.Root>
    </MessageScroller.Provider>
  );
}

export function Message({
  id,
  isTheirs,
  children,
}: {
  id: string;
  isTheirs: boolean;
  children: ReactNode;
}) {
  return (
    <MessageScroller.Item
      messageId={id}
      scrollAnchor={isTheirs}
      className={`flex min-w-0 shrink-0 flex-col gap-2.5 wrap-break-word ${isTheirs ? "items-end" : ""}`}
    >
      {children}
    </MessageScroller.Item>
  );
}

export function Bubble({ children }: { children: ReactNode }) {
  return (
    <p className="w-fit max-w-[84%] rounded-[20px] rounded-br-md bg-[color-mix(in_srgb,var(--color-sunset-start)_30%,var(--color-surface))] px-4 py-2.5">
      {children}
    </p>
  );
}
