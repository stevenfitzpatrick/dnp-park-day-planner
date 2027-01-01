import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { fieldLabel } from "./field.tsx";

const stepButton =
  "grid size-[44px] shrink-0 place-items-center rounded-lg border border-field bg-surface disabled:opacity-40";

/**
 * An impossible number is shown back with an error and reported as unknown (null). UI SDK would
 * quietly move it to the nearest limit, so 1100 cm would become 220 cm and pass every height
 * rule. That is why the limits are kept here and not passed to `NumberInput`.
 */
export function NumberField({
  label,
  hideLabel = false,
  unit,
  value,
  min,
  max,
  step = 1,
  startAt,
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  unit?: string;
  value: number | null;
  min: number;
  max: number;
  step?: number;
  startAt?: number;
  onChange: (value: number | null) => void;
}) {
  // What is in the box while it differs from the saved value: mid-edit, or rejected.
  const [draft, setDraft] = useState<number | null>();
  const [rejected, setRejected] = useState(false);
  const shown = draft === undefined ? value : draft;
  const isAllowed = (n: number | null) => n === null || (n >= min && n <= max);
  const invalid = rejected && !isAllowed(shown);

  const settle = (next: number | null) => {
    const allowed = isAllowed(next);
    setRejected(!allowed);
    setDraft(allowed ? undefined : next);
    onChange(allowed ? next : null);
  };

  return (
    <Field
      invalid={invalid}
      className="flex min-h-12 flex-wrap items-center justify-between gap-x-2"
    >
      <FieldLabel className={hideLabel ? "sr-only" : fieldLabel}>
        {label} {unit && <span className="font-normal text-muted">({unit})</span>}
      </FieldLabel>
      <NumberInput
        value={shown}
        step={step}
        format={{ useGrouping: false }}
        onValueChange={(next, details) => {
          const typed = details.reason === "input-change" || details.reason === "input-commit";
          const starts = shown === null && startAt !== undefined;
          if (typed || next === null || (isAllowed(next) && !starts) || !isAllowed(shown)) {
            setDraft(next);
            return;
          }
          // Stepping stops at a limit, and starts from one when the box is empty.
          details.cancel();
          if (starts) {
            settle(startAt);
            return;
          }
          settle(Math.min(max, Math.max(min, next)));
        }}
        onValueCommit={settle}
      >
        <NumberInputGroup className="flex items-center gap-1">
          <NumberInputDecrement aria-label={`Decrease ${label}`} className={stepButton}>
            <Minus aria-hidden="true" size={18} />
          </NumberInputDecrement>
          <NumberInputControl
            placeholder="?"
            className="min-h-[44px] w-16 rounded-lg border border-field bg-surface text-center tabular-nums aria-invalid:border-2 aria-invalid:border-bad"
          />
          <NumberInputIncrement aria-label={`Increase ${label}`} className={stepButton}>
            <Plus aria-hidden="true" size={18} />
          </NumberInputIncrement>
        </NumberInputGroup>
      </NumberInput>
      {invalid && (
        <FieldError match role="alert" className="w-full py-1 text-bad text-sm">
          Not used. Enter a number from {min} to {max}.
        </FieldError>
      )}
    </Field>
  );
}
