import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Check, Plus } from "lucide-react";

export function AddToggle({
  name,
  pressed,
  onPress,
  corner = false,
}: {
  /** A small one that sits on the corner of a row's picture. */
  corner?: boolean;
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
      className={`group grid size-[44px] shrink-0 place-items-center rounded-full ${corner ? "text-ink" : "text-accent hover:bg-paper"}`}
    >
      <ToggleIcon
        className={`grid place-items-center rounded-full group-data-pressed:border-good group-data-pressed:bg-good group-data-pressed:text-surface ${corner ? "size-[24px] border border-field bg-surface group-hover:bg-paper" : "size-[32px] border-2 border-current"}`}
      >
        <Plus size={corner ? 16 : 20} strokeWidth={2.4} className="group-data-pressed:hidden" />
        <Check
          size={corner ? 16 : 20}
          strokeWidth={3}
          className="hidden group-data-pressed:block"
        />
      </ToggleIcon>
    </Toggle>
  );
}
