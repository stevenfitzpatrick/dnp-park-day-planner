/**
 * The only file that imports UI SDK. It is in beta, so screens depend on these components and
 * a breaking release is a change to one file.
 */
import { Button as SdkButton } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { Minus, Plus } from "lucide-react";
import { type ReactNode, useId } from "react";

const buttonStyles = {
  primary: "bg-night text-white hover:bg-night-soft",
  secondary: "border border-field bg-white text-ink hover:bg-paper",
  quiet: "text-night underline underline-offset-4 hover:text-night-soft",
};

export function Button({
  variant = "secondary",
  onClick,
  children,
}: {
  variant?: keyof typeof buttonStyles;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      onClick={onClick}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 font-semibold ${buttonStyles[variant]}`}
    >
      {children}
    </SdkButton>
  );
}

export function SwitchField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Field className="flex min-h-12 items-center justify-between gap-4">
      <div>
        <FieldLabel className="font-medium">{label}</FieldLabel>
        {description && (
          <FieldDescription className="text-muted text-sm">{description}</FieldDescription>
        )}
      </div>
      <Switch
        checked={checked}
        onCheckedChange={(next) => onChange(next)}
        className="flex h-8 w-14 shrink-0 items-center rounded-full bg-field p-1 motion-safe:transition-colors data-checked:bg-good"
      >
        <SwitchThumb className="size-6 rounded-full bg-white motion-safe:transition-transform data-checked:translate-x-6" />
      </Switch>
    </Field>
  );
}

const stepButton =
  "grid size-11 shrink-0 place-items-center rounded-lg border border-field bg-white disabled:opacity-40";

export function NumberField({
  label,
  hideLabel = false,
  unit,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  unit: string;
  value: number | null;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number | null) => void;
}) {
  return (
    <Field className="flex min-h-12 items-center justify-between gap-3">
      <FieldLabel className={hideLabel ? "sr-only" : "font-medium"}>
        {label} <span className="font-normal text-muted">({unit})</span>
      </FieldLabel>
      <NumberInput
        value={value}
        min={min}
        max={max}
        step={step}
        onValueCommit={(next) => onChange(next)}
      >
        <NumberInputGroup className="flex items-center gap-1">
          <NumberInputDecrement aria-label={`Decrease ${label}`} className={stepButton}>
            <Minus aria-hidden="true" size={18} />
          </NumberInputDecrement>
          <NumberInputControl
            placeholder="?"
            className="h-11 w-16 rounded-lg border border-field bg-white text-center tabular-nums"
          />
          <NumberInputIncrement aria-label={`Increase ${label}`} className={stepButton}>
            <Plus aria-hidden="true" size={18} />
          </NumberInputIncrement>
        </NumberInputGroup>
      </NumberInput>
    </Field>
  );
}

export function ToggleList({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: { id: string; name: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <ToggleGroup
      multiple
      aria-label={label}
      value={selected}
      onValueChange={(ids) => onChange([...ids])}
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <Toggle
          key={option.id}
          value={option.id}
          className="min-h-11 rounded-full border border-field bg-white px-4 text-sm data-pressed:border-night data-pressed:bg-night data-pressed:text-white"
        >
          {option.name}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

/** Native time and select inputs: phones already have excellent pickers for these. */
export function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        type="time"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 rounded-lg border border-field bg-white px-3 tabular-nums"
      />
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  hideLabel = false,
  value,
  options,
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  value: T;
  options: { id: T; name: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="flex min-h-12 items-center justify-between gap-3">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "font-medium"}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          const option = options.find((o) => o.id === event.target.value);
          if (option) onChange(option.id);
        }}
        className="h-11 min-w-0 rounded-lg border border-field bg-white px-3"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </div>
  );
}
