import { Button as SdkButton } from "@ui-sdk/react/button";
import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Plus, WandSparkles } from "lucide-react";
import { AddedMark } from "./added-mark.tsx";

const targetClass = "grid size-[44px] shrink-0 place-items-center rounded-full text-ink";
const circleClass =
  "grid size-[24px] place-items-center rounded-full border border-field bg-surface group-hover:bg-paper";

/** A small one that sits by a row's picture or time. */
export function AddToggle({
  label,
  pressed,
  onPress,
}: {
  label: string;
  pressed: boolean;
  /** False when the press only opened a question. */
  onPress: () => boolean;
}) {
  return (
    <Toggle
      aria-label={label}
      pressed={pressed}
      onPressedChange={(_, details) => {
        if (!onPress()) details.cancel();
      }}
      className={`group ${targetClass}`}
    >
      <ToggleIcon
        className={`${circleClass} group-data-pressed:border-0 group-data-pressed:bg-transparent`}
      >
        <Plus size={16} strokeWidth={2.4} className="group-data-pressed:hidden" />
        <AddedMark size={28} className="hidden group-data-pressed:block" />
      </ToggleIcon>
    </Toggle>
  );
}

/** Looks the same, but only opens a question, so it never shows as added. */
export function AddChoices({
  label,
  isWished,
  onPress,
}: {
  label: string;
  isWished: boolean;
  onPress: () => void;
}) {
  return (
    <SdkButton
      aria-label={label}
      aria-haspopup="dialog"
      onClick={onPress}
      className={`group ${targetClass}`}
    >
      <span className={circleClass}>
        {isWished ? (
          <WandSparkles aria-hidden="true" size={14} className="text-accent" />
        ) : (
          <Plus aria-hidden="true" size={16} strokeWidth={2.4} />
        )}
      </span>
    </SdkButton>
  );
}
