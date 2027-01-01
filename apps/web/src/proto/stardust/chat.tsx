import { Button } from "@ui-sdk/react/button";
import { Textarea } from "@ui-sdk/react/textarea";
import { ArrowDown, ArrowUp, Check, LoaderCircle, RotateCw, Square, WifiOff } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SuggestionCard } from "./card.tsx";
import { StardustIcon } from "./icon.tsx";
import { ask, isBusy, type Message, retry, starters, stop, useProto } from "./store.ts";

export type Look = "plain" | "bubbles";

const press = "transition-transform duration-150 active:scale-[0.97] motion-reduce:transition-none";

function Trace({ message }: { message: Message }) {
  const steps = message.steps ?? [];
  const thinking = message.state === "thinking";
  return (
    <p className={`flex items-center gap-2 text-muted text-sm ${thinking ? "min-h-6" : ""}`}>
      {thinking ? (
        <LoaderCircle aria-hidden="true" size={16} className="shrink-0 motion-safe:animate-spin" />
      ) : (
        <Check aria-hidden="true" size={16} className="shrink-0" />
      )}
      <span className={thinking ? "sd-shimmer" : ""}>
        {thinking ? "Looking at your day…" : steps.join(" · ")}
      </span>
    </p>
  );
}

function Reply({
  message,
  look,
  choiceRows,
}: {
  message: Message;
  look: Look;
  choiceRows: boolean;
}) {
  const { offline } = useProto();
  const bubble =
    look === "bubbles" ? "rounded-[22px] rounded-bl-md bg-paper px-4 py-2.5 w-fit max-w-[92%]" : "";
  return (
    <div className="space-y-3">
      <Trace message={message} />
      {message.text && (
        <p className={`text-pretty leading-relaxed ${bubble}`}>
          {message.text}
          {message.state === "streaming" && <span aria-hidden="true" className="sd-caret" />}
        </p>
      )}
      {message.choices && (
        <div className={`sd-in ${choiceRows ? "grid gap-2" : "flex flex-wrap gap-2"}`}>
          {message.choices.map(({ label, key }) => (
            <Button
              key={key}
              disabled={offline}
              focusableWhenDisabled
              onClick={() => ask(label, key)}
              className={`data-disabled:opacity-60 ${press} min-h-[44px] rounded-full border border-field bg-surface px-4 font-semibold text-accent hover:bg-paper ${choiceRows ? "w-full text-left" : "whitespace-nowrap"}`}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
      {message.card && <SuggestionCard message={message} card={message.card} />}
      {message.state === "stopped" && <p className="text-muted text-sm">Stopped.</p>}
      {message.state === "failed" && (
        <p className="flex items-center gap-2 text-warn">
          <WifiOff aria-hidden="true" size={18} className="shrink-0" /> That didn’t send. No signal.
        </p>
      )}
      {(message.state === "stopped" || message.state === "failed") && (
        <Button
          onClick={() => retry(message.id, message.key ?? "other")}
          className={`${press} inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-field px-4 font-semibold text-accent hover:bg-paper`}
        >
          <RotateCw aria-hidden="true" size={18} /> Try again
        </Button>
      )}
    </div>
  );
}

/** A new question settles near the top and the answer fills in under it, so the page never chases. */
export function Transcript({
  look = "plain",
  choiceRows = false,
  empty,
  className = "",
}: {
  look?: Look;
  choiceRows?: boolean;
  empty: ReactNode;
  className?: string;
}) {
  const { messages } = useProto();
  const scroller = useRef<HTMLElement>(null);
  const [below, setBelow] = useState(false);
  const [height, setHeight] = useState(0);
  const lastAsked = messages.findLast((m) => m.from === "you")?.id;
  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    const end = [...el.querySelectorAll("[data-turn-id]")].at(-1)?.lastElementChild;
    const hidden = end ? end.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom : 0;
    setBelow(hidden > 24);
  };
  useEffect(measure);
  useEffect(() => {
    const el = scroller.current;
    const turn = el?.querySelector<HTMLElement>(`[data-turn-id="${lastAsked}"]`);
    if (!el || !turn) return;
    setHeight(el.clientHeight);
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ top: turn.offsetTop - 8, behavior: calm ? "auto" : "smooth" });
    });
  }, [lastAsked]);
  const last = messages.at(-1);
  const turns = messages.filter((m) => m.from === "you");
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <section
        ref={scroller}
        onScroll={measure}
        aria-label="Conversation"
        className={`rounded-scroller relative min-h-0 flex-1 overscroll-contain px-4 ${className}`}
      >
        {messages.length === 0 ? (
          <div className="flex min-h-full flex-col">{empty}</div>
        ) : (
          <div className="space-y-5 py-3">
            {turns.map((you, index) => {
              const reply = messages[messages.indexOf(you) + 1];
              return (
                <div
                  key={you.id}
                  data-turn-id={you.id}
                  className="space-y-3"
                  style={
                    index === turns.length - 1 && height ? { minHeight: height - 24 } : undefined
                  }
                >
                  <p className="sd-in ml-auto w-fit max-w-[85%] rounded-[22px] rounded-br-md bg-accent/12 px-4 py-2.5">
                    <span className="sr-only">You: </span>
                    {you.text}
                  </p>
                  {reply && <Reply message={reply} look={look} choiceRows={choiceRows} />}
                </div>
              );
            })}
          </div>
        )}
      </section>
      <p className="sr-only" role="status">
        {last?.state === "thinking"
          ? "Stardust is thinking"
          : last?.state === "done" && last.from === "stardust"
            ? `Stardust: ${last.text}`
            : ""}
      </p>
      {below && messages.length > 0 && (
        <Button
          aria-label="Jump to latest"
          onClick={() =>
            [...(scroller.current?.querySelectorAll("[data-turn-id]") ?? [])]
              .at(-1)
              ?.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" })
          }
          className="absolute bottom-2 left-1/2 grid size-[44px] -translate-x-1/2 place-items-center rounded-full border border-line bg-surface text-ink shadow-lg"
        >
          <ArrowDown aria-hidden="true" size={20} />
        </Button>
      )}
    </div>
  );
}

export function Composer({
  before,
  placeholder = "Ask Stardust",
  note = true,
  onSent,
}: {
  before?: ReactNode;
  placeholder?: string;
  note?: boolean;
  onSent?: () => void;
}) {
  const { messages, offline } = useProto();
  const [text, setText] = useState("");
  const busy = isBusy(messages);
  const send = () => {
    if (busy || offline || !text.trim()) return;
    ask(text);
    setText("");
    onSent?.();
  };
  return (
    <div className="space-y-1.5">
      {offline && (
        <p className="flex items-start gap-2 rounded-2xl bg-warn-soft px-3 py-2 text-sm text-warn">
          <WifiOff aria-hidden="true" size={18} className="mt-0.5 shrink-0" />
          No signal. Your day still works. Stardust will be back with your connection.
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex items-end gap-1 rounded-[28px] border border-field bg-surface p-1.5 text-ink focus-within:outline-3 focus-within:outline-focus"
      >
        {before}
        <Textarea
          autoResize
          rows={1}
          aria-label="Message Stardust"
          placeholder={placeholder}
          value={text}
          maxLength={500}
          enterKeyHint="send"
          onValueChange={(next) => setText(next)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            send();
          }}
          className="max-h-32 min-h-[44px] min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-muted"
        />
        {busy ? (
          <Button
            aria-label="Stop"
            onClick={stop}
            className={`${press} grid size-[44px] shrink-0 place-items-center rounded-full bg-ink text-surface`}
          >
            <Square aria-hidden="true" size={16} className="fill-current" />
          </Button>
        ) : (
          <Button
            type="submit"
            aria-label="Send"
            disabled={offline || !text.trim()}
            focusableWhenDisabled
            className={`${press} grid size-[44px] shrink-0 place-items-center rounded-full bg-accent text-on-accent data-disabled:bg-paper data-disabled:text-muted`}
          >
            <ArrowUp aria-hidden="true" size={22} />
          </Button>
        )}
      </form>
      {note && (
        <p className="text-center text-muted text-xs">
          Sample answers with made-up times. Nothing changes until you tap.
        </p>
      )}
    </div>
  );
}

export function Starters({ layout }: { layout: "rows" | "chips" | "tiles" }) {
  const { offline } = useProto();
  const wraps = {
    rows: "grid gap-1",
    chips: "flex flex-wrap gap-2",
    tiles: "grid gap-2 desk:grid-cols-3",
  };
  const items = {
    rows: "flex min-h-[48px] w-full items-center gap-4 rounded-2xl px-2 text-left hover:bg-paper",
    chips:
      "min-h-[44px] whitespace-nowrap rounded-full border border-line bg-surface px-4 text-ink hover:bg-paper",
    tiles:
      "min-h-[48px] w-full rounded-2xl border border-line bg-surface px-4 py-3 text-left text-ink hover:bg-paper desk:min-h-[88px]",
  };
  return (
    <div className={wraps[layout]}>
      {starters.map(({ label, key }) => (
        <Button
          key={key}
          disabled={offline}
          focusableWhenDisabled
          onClick={() => ask(label, key)}
          className={`${press} font-semibold data-disabled:opacity-60 ${items[layout]}`}
        >
          {layout === "rows" && <StardustIcon size={18} className="shrink-0 text-accent" />}
          {label}
        </Button>
      ))}
    </div>
  );
}
