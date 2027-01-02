import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Plus, WandSparkles } from "lucide-react";
import { AddedMark } from "./added-mark.tsx";

/** A small one that sits by a row's picture or time. */
export function AddToggle({
  label,
  pressed,
  isWished = false,
  onPress,
}: {
  label: string;
  pressed: boolean;
  /** Shows a wand until it is pressed. */
  isWished?: boolean;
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
      className="group grid size-[44px] shrink-0 place-items-center rounded-full text-ink"
    >
      <ToggleIcon className="grid size-[24px] place-items-center rounded-full border border-field bg-surface group-hover:bg-paper group-data-pressed:border-0 group-data-pressed:bg-transparent">
        {isWished ? (
          <WandSparkles size={14} className="text-accent group-data-pressed:hidden" />
        ) : (
          <Plus size={16} strokeWidth={2.4} className="group-data-pressed:hidden" />
        )}
        <AddedMark size={28} className="hidden group-data-pressed:block" />
      </ToggleIcon>
    </Toggle>
  );
}
