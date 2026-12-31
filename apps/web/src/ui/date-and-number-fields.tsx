import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { TimeInput } from "@ui-sdk/react/time-input";
import { CalendarDays, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { type FocusEvent, type SyntheticEvent, useMemo, useState } from "react";
import { fieldLabel, type InputProps, inputBox, LabelledField, popupBox } from "./controls.tsx";

const segmentedBox = `${inputBox} flex items-center tabular-nums focus-within:outline-2 focus-within:outline-focus focus-within:outline-offset-2`;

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

export function TimeField({ label, value, error, onChange }: InputProps) {
  return (
    <LabelledField label={label} error={error} problem="Finish the time, or clear it.">
      <TimeInput
        hourCycle={24}
        value={value || null}
        onValueChange={(next) => onChange(next ?? "")}
        className={`${segmentedBox} px-2 [&_input]:min-h-[36px] [&_input]:w-9 [&_input]:rounded-md [&_input]:bg-transparent [&_input]:text-center [&_input]:outline-none [&_input]:placeholder:text-muted [&_input]:selection:bg-accent [&_input]:selection:text-on-accent [&_input]:focus:bg-accent [&_input]:focus:text-on-accent [&_input]:focus:placeholder:text-on-accent`}
      />
    </LabelledField>
  );
}

const monthButton =
  "grid size-[44px] place-items-center rounded-full text-accent hover:bg-paper data-disabled:opacity-40";

const dateInput =
  "min-h-[42px] w-[7rem] min-w-[5.5rem] rounded-lg phone:flex-1 bg-transparent text-center outline-none placeholder:text-muted";

const showProblem = ({ target }: FocusEvent) => {
  if (target instanceof HTMLInputElement) target.checkValidity();
};

type DateRange = { first: string; last: string };

const dayAt = ({ target }: SyntheticEvent) =>
  target instanceof Element
    ? target.closest<HTMLElement>("[data-value]:not([data-disabled])")?.dataset.value
    : undefined;

const toRange = (a: string, b: string): DateRange =>
  a < b ? { first: a, last: b } : { first: b, last: a };

function RangeDays({
  value,
  hint,
  endHint,
  summarise,
}: {
  value: DateRange | null;
  hint: string;
  endHint: string;
  summarise: (range: DateRange) => string;
}) {
  const [start, setStart] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const [hovered, setHovered] = useState<string>();
  const end = hovered ?? focused;
  const picking = start && end && start !== end ? toRange(start, end) : null;
  const range = start ? picking : value;
  const pick = (event: SyntheticEvent) => {
    const day = dayAt(event);
    if (day) setStart(start ? undefined : day);
  };
  return (
    <>
      <CalendarGrid
        onClick={pick}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") pick(event);
          if (event.key === "Escape") setStart(undefined);
        }}
        onFocus={(event) => setFocused(dayAt(event))}
        onPointerOver={(event) => setHovered(dayAt(event))}
        onPointerLeave={() => setHovered(undefined)}
        className="w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-[2px]"
      >
        <CalendarWeekdays>
          {(index) => (
            <CalendarWeekday
              index={index}
              className="h-[32px] font-medium text-[14px] text-muted"
            />
          )}
        </CalendarWeekdays>
        <CalendarWeeks>
          {(cell) => (
            <CalendarDay
              value={cell.date}
              className="h-[44px] cursor-pointer rounded-full text-center align-middle text-[clamp(16px,1rem,20px)] tabular-nums hover:bg-paper data-outside:text-muted data-disabled:cursor-default data-range-middle:rounded-none data-range-middle:bg-accent/15 data-range-end:bg-accent data-range-start:bg-accent data-today:font-bold data-range-end:text-on-accent data-range-start:text-on-accent data-range-end:press-on-fill data-range-start:press-on-fill data-disabled:opacity-40 data-today:underline data-today:underline-offset-4 forced-colors:data-range-end:bg-[Highlight] forced-colors:data-range-start:bg-[Highlight]"
            />
          )}
        </CalendarWeeks>
      </CalendarGrid>
      <p
        aria-live="polite"
        className={`grid min-h-12 place-items-center pt-2 text-center ${range ? "font-bold" : "text-muted text-sm"}`}
      >
        {range ? summarise(range) : start ? endHint : hint}
      </p>
    </>
  );
}

export function DateRangeField({
  label,
  startLabel,
  endLabel,
  hint,
  endHint,
  summarise,
  problem,
  value,
  min,
  maxDays,
  error,
  onChange,
}: {
  label: string;
  startLabel: string;
  endLabel: string;
  hint: string;
  endHint: string;
  summarise: (range: DateRange) => string;
  problem: string;
  value: DateRange | null;
  min: string;
  maxDays: number;
  error?: string | undefined;
  onChange: (value: DateRange | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<HTMLElement | null>(null);
  const { first = null, last = null } = value ?? {};
  const range = useMemo(
    (): [string, string] | null => (first && last ? [first, last] : null),
    [first, last],
  );
  return (
    <LabelledField
      label={label}
      note={value ? summarise(value) : undefined}
      error={error}
      problem={problem}
      onBlur={showProblem}
    >
      <DatePicker
        mode="range"
        className="min-w-0 max-w-full phone:w-full"
        locale="en-GB"
        timeZone="Europe/Paris"
        presentation="auto"
        value={range}
        min={min}
        maxDays={maxDays}
        open={open}
        onOpenChange={setOpen}
        onValueChange={(next) => {
          const [first, last] = Array.isArray(next) ? next : [];
          onChange(first && last ? { first, last } : null);
        }}
      >
        <div ref={setBox} className={`${segmentedBox} phone:flex-wrap`}>
          <DatePickerInput
            aria-label={startLabel}
            inputMode="none"
            placeholder={startLabel}
            onClick={() => setOpen(true)}
            className={dateInput}
          />
          <span aria-hidden="true" className="text-muted">
            –
          </span>
          <DatePickerInput
            end
            aria-label={endLabel}
            inputMode="none"
            placeholder={endLabel}
            onClick={() => setOpen(true)}
            className={dateInput}
          />
          <DatePickerTrigger
            aria-label={`Open the calendar for ${label}`}
            className="grid size-[42px] shrink-0 place-items-center rounded-lg text-accent"
          >
            <CalendarDays aria-hidden="true" size={20} />
          </DatePickerTrigger>
        </div>
        <DatePickerContent
          anchor={box}
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className={`${popupBox} p-[12px]`}
        >
          <div className="mx-auto w-[308px] max-w-full">
            <div className="flex items-center justify-between">
              <CalendarPrevious className={monthButton}>
                <ChevronLeft aria-hidden="true" size={22} />
              </CalendarPrevious>
              <CalendarHeading className="font-bold text-title" />
              <CalendarNext className={monthButton}>
                <ChevronRight aria-hidden="true" size={22} />
              </CalendarNext>
            </div>
            <RangeDays value={value} hint={hint} endHint={endHint} summarise={summarise} />
          </div>
        </DatePickerContent>
      </DatePicker>
    </LabelledField>
  );
}
