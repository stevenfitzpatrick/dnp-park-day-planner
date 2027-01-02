import { Toggle, ToggleIcon } from "@ui-sdk/react/toggle";
import { Check, Plus, WandSparkles } from "lucide-react";

export function AddToggle({
  label,
  pressed,
  isWished = false,
  onPress,
  corner = false,
}: {
  /** A small one that sits on the corner of a row's picture. */
  corner?: boolean;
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
      className={`group grid size-[44px] shrink-0 place-items-center rounded-full ${corner ? "text-ink" : "text-accent hover:bg-paper"}`}
    >
      <ToggleIcon
        className={`grid place-items-center rounded-full group-data-pressed:border-good group-data-pressed:bg-good group-data-pressed:text-surface ${corner ? "size-[24px] border border-field bg-surface group-hover:bg-paper" : "size-[32px] border-2 border-current"}`}
      >
        {isWished ? (
          <WandSparkles size={corner ? 14 : 18} className="text-accent group-data-pressed:hidden" />
        ) : (
          <Plus size={corner ? 16 : 20} strokeWidth={2.4} className="group-data-pressed:hidden" />
        )}
        <Check
          size={corner ? 16 : 20}
          strokeWidth={3}
          className="hidden group-data-pressed:block"
        />
      </ToggleIcon>
    </Toggle>
  );
}
