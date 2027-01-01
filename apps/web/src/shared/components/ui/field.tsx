import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import type { FocusEvent, ReactNode } from "react";

export const fieldLabel = "flex-1 basis-20 font-medium";

export const inputBox =
  "min-h-[44px] min-w-0 max-w-full rounded-lg border border-field bg-surface group-data-invalid/field:border-2 group-data-invalid/field:border-bad";

export const popupBox =
  "z-50 border border-line bg-surface text-ink shadow-scene outline-none [--sheet-backdrop:rgb(0_0_0/0.6)] data-[presentation=popover]:popover-motion data-[presentation=popover]:rounded-3xl data-[presentation=sheet]:rounded-t-3xl data-[presentation=sheet]:pb-[max(24px,env(safe-area-inset-bottom))]";

export type InputProps = {
  label: string;
  value: string;
  error?: string | undefined;
  onChange: (value: string) => void;
};

export function LabelledField({
  label,
  hideLabel = false,
  labelAbove = false,
  note,
  error,
  problem,
  onBlur,
  children,
}: {
  label: string;
  hideLabel?: boolean;
  labelAbove?: boolean;
  note?: string | undefined;
  error: string | undefined;
  problem?: string;
  onBlur?: (event: FocusEvent) => void;
  children: ReactNode;
}) {
  return (
    <Field
      {...(error !== undefined && { invalid: true })}
      {...(onBlur && { onBlur })}
      className={`group/field flex ${labelAbove ? "flex-col items-start gap-1.5" : "min-h-12 flex-wrap items-center justify-between gap-x-2"}`}
    >
      <div
        className={
          hideLabel || labelAbove
            ? "contents"
            : "flex flex-1 basis-20 flex-wrap items-baseline justify-between gap-x-2 desk:block"
        }
      >
        <FieldLabel className={hideLabel ? "sr-only" : labelAbove ? "font-medium" : fieldLabel}>
          {label}
        </FieldLabel>
        {note && <p className="text-muted text-sm">{note}</p>}
      </div>
      {children}
      <FieldError
        {...(error !== undefined && { match: true })}
        className="w-full py-1 text-bad text-sm"
      >
        {error ?? problem}
      </FieldError>
    </Field>
  );
}

export function TextField({ label, value, error, onChange }: InputProps) {
  return (
    <LabelledField label={label} error={error}>
      <Input
        value={value}
        maxLength={60}
        autoComplete="off"
        onValueChange={(next) => onChange(next)}
        className={`${inputBox} w-56 px-3`}
      />
    </LabelledField>
  );
}

export function EmailField({
  label,
  value,
  error,
  action,
  onChange,
}: InputProps & { action?: ReactNode }) {
  return (
    <LabelledField label={label} labelAbove error={error}>
      <div className="flex w-full items-center gap-2">
        <Input
          type="email"
          value={value}
          maxLength={254}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onValueChange={(next) => onChange(next)}
          className={`${inputBox} flex-1 px-3`}
        />
        {action}
      </div>
    </LabelledField>
  );
}

export const segmentedBox = `${inputBox} flex items-center tabular-nums focus-within:outline-3 focus-within:outline-focus focus-within:-outline-offset-3`;
