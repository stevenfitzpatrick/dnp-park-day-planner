import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Check, Plus } from "lucide-react";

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
      className="group grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
    >
      <ToggleIcon className="grid size-[32px] place-items-center rounded-full border-2 border-current group-data-pressed:border-good group-data-pressed:bg-good group-data-pressed:text-surface">
        <Plus size={20} strokeWidth={2.4} className="group-data-pressed:hidden" />
        <Check size={20} strokeWidth={3} className="hidden group-data-pressed:block" />
      </ToggleIcon>
    </Toggle>
  );
}
