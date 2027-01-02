import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Plus } from "lucide-react";
import { AddedMark } from "./added-mark.tsx";

/** A small one that sits by a row's picture or time. */
export function AddToggle({
  name,
  pressed,
  onPress,
}: {
  name: string;
  pressed: boolean;
  /** False when the press only opened a question. */
  onPress: () => boolean;
}) {
  return (
    <Toggle
      aria-label={`Add ${name} to your day`}
      pressed={pressed}
      onPressedChange={(_, details) => {
        if (!onPress()) details.cancel();
      }}
      className="group grid size-[44px] shrink-0 place-items-center rounded-full text-ink"
    >
      <ToggleIcon className="grid size-[24px] place-items-center rounded-full border border-field bg-surface group-hover:bg-paper group-data-pressed:border-0 group-data-pressed:bg-transparent">
        <Plus size={16} strokeWidth={2.4} className="group-data-pressed:hidden" />
        <AddedMark size={28} className="hidden group-data-pressed:block" />
      </ToggleIcon>
    </Toggle>
  );
}
