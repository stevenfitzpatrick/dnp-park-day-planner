/**
 * The only file that imports UI SDK. It is in beta, so screens depend on these components and
 * a breaking release is a change to one file.
 */
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { Button as SdkButton } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field";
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
import { Fragment, type ReactNode, useId, useState } from "react";

const buttonStyles = {
  primary:
    "border border-transparent bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent hover:to-accent",
  secondary: "border border-field bg-surface text-ink hover:bg-paper",
  quiet: "text-accent underline underline-offset-4 hover:decoration-2",
};

const buttonClass = (variant: keyof typeof buttonStyles) =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-3 font-semibold ${buttonStyles[variant]}`;

export function Button({
  variant = "secondary",
  type = "button",
  onClick,
  children,
}: {
  variant?: keyof typeof buttonStyles;
  type?: "button" | "submit";
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton type={type} {...(onClick && { onClick })} className={buttonClass(variant)}>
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
        className="flex h-[32px] w-[56px] shrink-0 items-center rounded-full bg-field p-[4px] motion-safe:transition-colors data-checked:bg-good"
      >
        <SwitchThumb className="size-[24px] rounded-full bg-surface motion-safe:transition-transform data-checked:translate-x-[24px]" />
      </Switch>
    </Field>
  );
}

/** Long labels wrap beside their control, until large text leaves no room and it drops below. */
const fieldLabel = "flex-1 basis-20 font-medium";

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
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  unit?: string;
  value: number | null;
  min: number;
  max: number;
  step?: number;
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
          if (typed || next === null || isAllowed(next) || !isAllowed(shown)) {
            setDraft(next);
            return;
          }
          // Stepping stops at a limit, and starts from one when the box is empty.
          details.cancel();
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
          className="min-h-11 rounded-full border border-field bg-surface px-4 text-sm data-pressed:border-accent data-pressed:bg-accent data-pressed:text-on-accent"
        >
          {option.name}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

/** Asks before doing something that cannot be undone. */
export function ConfirmButton({
  label,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  label: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger className={buttonClass("quiet")}>{label}</AlertDialogTrigger>
      <AlertDialogBackdrop className="fixed inset-0 m-0 bg-black/60" />
      <AlertDialogContent className="fixed inset-0 m-auto h-fit w-[min(26rem,calc(100vw-32px))] space-y-3 rounded-3xl border border-line bg-surface p-[24px] text-ink">
        <AlertDialogTitle className="font-bold text-title text-xl">{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <AlertDialogClose className={buttonClass("secondary")}>Cancel</AlertDialogClose>
          <AlertDialogClose className={buttonClass("primary")} onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const nativeInput =
  "min-h-[44px] min-w-0 max-w-full rounded-lg border border-field bg-surface px-3 aria-invalid:border-2 aria-invalid:border-bad";

/** A label, a native control and its error. Phones already have excellent pickers for these. */
function NativeField({
  label,
  hideLabel = false,
  error,
  children,
}: {
  label: string;
  hideLabel?: boolean;
  error?: string | undefined;
  children: (field: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-2">
      <label htmlFor={id} className={hideLabel ? "sr-only" : fieldLabel}>
        {label}
      </label>
      {children({
        id,
        "aria-invalid": error !== undefined,
        "aria-describedby": error === undefined ? undefined : errorId,
      })}
      {error !== undefined && (
        <p id={errorId} className="w-full py-1 text-bad text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

type NativeInputProps = {
  label: string;
  value: string;
  error?: string | undefined;
  onChange: (value: string) => void;
};

export function TimeField({ label, value, error, onChange }: NativeInputProps) {
  return (
    <NativeField label={label} error={error}>
      {(field) => (
        <input
          {...field}
          type="time"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${nativeInput} tabular-nums`}
        />
      )}
    </NativeField>
  );
}

export function DateField({
  label,
  value,
  min,
  error,
  onChange,
}: NativeInputProps & { min: string }) {
  return (
    <NativeField label={label} error={error}>
      {(field) => (
        <input
          {...field}
          type="date"
          value={value}
          min={min}
          onChange={(event) => onChange(event.target.value)}
          className={`${nativeInput} tabular-nums`}
        />
      )}
    </NativeField>
  );
}

export function TextField({ label, value, error, onChange }: NativeInputProps) {
  return (
    <NativeField label={label} error={error}>
      {(field) => (
        <input
          {...field}
          type="text"
          value={value}
          maxLength={60}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
          className={`${nativeInput} w-56`}
        />
      )}
    </NativeField>
  );
}

export function SelectField<T extends string>({
  label,
  hideLabel = false,
  value,
  options,
  error,
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  value: T;
  /** Options that share a `group` are listed under that heading. */
  options: { id: T; name: string; group?: string }[];
  error?: string | undefined;
  onChange: (value: T) => void;
}) {
  return (
    <NativeField label={label} hideLabel={hideLabel} error={error}>
      {(field) => (
        <select
          {...field}
          value={value}
          onChange={(event) => {
            const option = options.find((o) => o.id === event.target.value);
            if (option) onChange(option.id);
          }}
          className={nativeInput}
        >
          {[...new Set(options.map((option) => option.group))].map((group) => {
            const items = options
              .filter((option) => option.group === group)
              .map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ));
            return group ? (
              <optgroup key={group} label={group}>
                {items}
              </optgroup>
            ) : (
              <Fragment key="ungrouped">{items}</Fragment>
            );
          })}
        </select>
      )}
    </NativeField>
  );
}
