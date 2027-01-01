import { isComposing } from "@ui-sdk/core";
import { Button as SdkButton } from "@ui-sdk/react/button";
import { Textarea } from "@ui-sdk/react/textarea";
import { ArrowUp, Square } from "lucide-react";
import { type ReactNode, type Ref, useState } from "react";

export function MessageBox({
  label,
  placeholder,
  maxLength,
  isBusy,
  disabled,
  before,
  onSend,
  onStop,
}: {
  label: string;
  placeholder: string;
  maxLength: number;
  isBusy: boolean;
  disabled: boolean;
  before: ReactNode;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const [text, setText] = useState("");
  const canSend = !isBusy && !disabled && text.trim() !== "";
  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className="flex items-end gap-1 rounded-[28px] border border-field bg-surface p-[5px] text-ink focus-within:outline-3 focus-within:outline-focus focus-within:-outline-offset-3"
    >
      {before}
      <Textarea
        autoResize
        rows={1}
        aria-label={label}
        placeholder={placeholder}
        value={text}
        maxLength={maxLength}
        enterKeyHint="send"
        onValueChange={(next) => setText(next)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || isComposing(event)) return;
          event.preventDefault();
          send();
        }}
        className="max-h-32 min-h-[44px] min-w-0 flex-1 resize-none bg-transparent px-2 py-[10px] outline-none placeholder:text-muted"
      />
      {isBusy ? (
        <SdkButton
          aria-label="Stop"
          onClick={onStop}
          className="grid size-[44px] shrink-0 place-items-center rounded-full bg-ink text-surface"
        >
          <Square aria-hidden="true" size={16} className="fill-current" />
        </SdkButton>
      ) : (
        <SdkButton
          type="submit"
          aria-label="Send"
          disabled={!canSend}
          focusableWhenDisabled
          className="grid size-[44px] shrink-0 place-items-center rounded-full bg-accent text-on-accent ring-on-fill data-disabled:bg-paper data-disabled:text-muted"
        >
          <ArrowUp aria-hidden="true" size={22} />
        </SdkButton>
      )}
    </form>
  );
}

const quickReplyStyles = {
  pill: "min-h-[44px] rounded-full border border-field bg-surface px-4 text-accent",
  row: "card-row flex min-h-[48px] items-center gap-4 rounded-2xl text-left",
};

/** A question or an answer ready to send with one tap. */
export function QuickReply({
  look,
  disabled,
  onPress,
  children,
}: {
  look: keyof typeof quickReplyStyles;
  disabled: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      disabled={disabled}
      focusableWhenDisabled
      onClick={onPress}
      className={`font-semibold hover:bg-paper data-disabled:opacity-60 ${quickReplyStyles[look]}`}
    >
      {children}
    </SdkButton>
  );
}

const smallStyles = {
  fill: "w-full bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill",
  outline: "border border-field bg-surface text-ink hover:bg-paper",
};

export function CardButton({
  look,
  ref,
  onPress,
  children,
}: {
  look: keyof typeof smallStyles;
  ref?: Ref<HTMLButtonElement>;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      ref={ref}
      onClick={onPress}
      className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 font-semibold ${smallStyles[look]}`}
    >
      {children}
    </SdkButton>
  );
}
