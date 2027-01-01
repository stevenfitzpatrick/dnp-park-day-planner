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
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@ui-sdk/react/field";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { CalendarDays, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import {
  type FocusEvent,
  type ReactNode,
  type SyntheticEvent,
  useId,
  useMemo,
  useState,
} from "react";
import {
  fieldLabel,
  type InputProps,
  inputBox,
  LabelledField,
  popupBox,
  SelectBox,
} from "./controls.tsx";

const segmentedBox = `${inputBox} flex items-center tabular-nums focus-within:outline-3 focus-within:outline-focus focus-within:-outline-offset-3`;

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

const twoDigits = (n: number) => String(n).padStart(2, "0");
const FIRST_HOUR = 6;
const NO_TIME = "none";
const inGroup = (group: string) => (id: string) => ({ id, name: id, group });
const hours = Array.from({ length: 24 }, (_, i) => twoDigits((FIRST_HOUR + i) % 24)).map(
  inGroup("Hour"),
);
const fiveMinutes = Array.from({ length: 12 }, (_, i) => twoDigits(i * 5));

export function TimeField({
  label,
  value,
  error,
  optional = false,
  onChange,
}: InputProps & { optional?: boolean }) {
  const errorId = useId();
  const [hour = "", savedMinute] = value ? value.split(":") : [];
  const [waitingMinute, setWaitingMinute] = useState("");
  const minute = savedMinute ?? waitingMinute;
  const minutes = [...new Set([...fiveMinutes, ...(minute ? [minute] : [])])].toSorted();
  return (
    <FieldSet
      {...(error !== undefined && { "data-invalid": "" })}
      className="group/field flex min-h-12 flex-wrap items-center justify-between gap-x-2"
    >
      <FieldLegend render={<div />} className={`${fieldLabel} flex-1 basis-20`}>
        {label}
      </FieldLegend>
      <div className="flex items-center gap-1.5">
        <SelectBox
          keepsWidth
          label="Hour"
          placeholder="––"
          value={hour}
          options={[
            ...(optional && hour ? [{ id: NO_TIME, name: "No time", group: "Hour" }] : []),
            ...hours,
          ]}
          describedBy={error === undefined ? undefined : errorId}
          onChange={(next) => {
            setWaitingMinute("");
            onChange(next === NO_TIME ? "" : `${next}:${minute || "00"}`);
          }}
        />
        <span aria-hidden="true">:</span>
        <SelectBox
          keepsWidth
          label="Minutes"
          placeholder="––"
          value={minute}
          options={minutes.map(inGroup("Minutes"))}
          onChange={(next) => (hour ? onChange(`${hour}:${next}`) : setWaitingMinute(next))}
        />
      </div>
      {error !== undefined && (
        <p id={errorId} className="w-full py-1 text-bad text-sm">
          {error}
        </p>
      )}
    </FieldSet>
  );
}

const monthButton =
  "grid size-[44px] place-items-center rounded-full text-accent hover:bg-paper data-disabled:opacity-40";

const dateInput =
  "min-h-[42px] w-[7rem] min-w-[5.5rem] rounded-lg phone:flex-1 bg-transparent text-center outline-none placeholder:text-muted";

const showProblem = ({ target }: FocusEvent) => {
  if (target instanceof HTMLInputElement) target.checkValidity();
};

const calendarDay =
  "h-[44px] cursor-pointer rounded-full text-center align-middle text-[clamp(16px,1rem,20px)] tabular-nums hover:bg-paper data-outside:text-muted data-disabled:cursor-default data-range-middle:rounded-none data-range-middle:bg-accent/15 data-range-end:bg-accent data-range-start:bg-accent data-today:font-bold data-range-end:ring-on-fill data-range-start:ring-on-fill data-range-end:text-on-accent data-range-start:text-on-accent data-disabled:opacity-40 data-today:underline data-today:underline-offset-4 forced-colors:data-range-end:bg-[Highlight] forced-colors:data-range-start:bg-[Highlight]";

const singleDay =
  "h-[44px] cursor-pointer rounded-full text-center align-middle text-[clamp(16px,1rem,20px)] tabular-nums hover:bg-paper data-outside:text-muted data-disabled:cursor-default data-today:font-bold data-disabled:opacity-40 data-today:underline data-today:underline-offset-4 data-selected:bg-accent data-selected:text-on-accent data-selected:ring-on-fill forced-colors:data-selected:bg-[Highlight]";

const calendarGrid = "w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-[2px]";

const Weekdays = () => (
  <CalendarWeekdays>
    {(index) => (
      <CalendarWeekday index={index} className="h-[32px] font-medium text-[14px] text-muted" />
    )}
  </CalendarWeekdays>
);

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
        className={calendarGrid}
      >
        <Weekdays />
        <CalendarWeeks>
          {(cell) => <CalendarDay value={cell.date} className={calendarDay} />}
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

function CalendarOpener({ label }: { label: string }) {
  return (
    <DatePickerTrigger
      aria-label={`Open the calendar for ${label}`}
      className="grid size-[42px] shrink-0 place-items-center rounded-lg text-accent"
    >
      <CalendarDays aria-hidden="true" size={20} />
    </DatePickerTrigger>
  );
}

function CalendarPopup({ anchor, children }: { anchor: HTMLElement | null; children: ReactNode }) {
  return (
    <DatePickerContent
      anchor={anchor}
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
        {children}
      </div>
    </DatePickerContent>
  );
}

export function DateField({
  label,
  problem,
  value,
  min,
  error,
  onChange,
}: {
  label: string;
  problem: string;
  value: string | null;
  min: string;
  error?: string | undefined;
  onChange: (value: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<HTMLElement | null>(null);
  return (
    <LabelledField label={label} error={error} problem={problem} onBlur={showProblem}>
      <DatePicker
        className="min-w-0 max-w-full phone:w-full"
        locale="en-GB"
        timeZone="Europe/Paris"
        presentation="auto"
        value={value}
        min={min}
        open={open}
        onOpenChange={setOpen}
        onValueChange={(next) => onChange(typeof next === "string" ? next : null)}
      >
        <div ref={setBox} className={segmentedBox}>
          <DatePickerInput
            aria-label={label}
            inputMode="none"
            placeholder="Choose a day"
            onClick={() => setOpen(true)}
            className={dateInput}
          />
          <CalendarOpener label={label} />
        </div>
        <CalendarPopup anchor={box}>
          <CalendarGrid className={calendarGrid}>
            <Weekdays />
            <CalendarWeeks>
              {(cell) => <CalendarDay value={cell.date} className={singleDay} />}
            </CalendarWeeks>
          </CalendarGrid>
        </CalendarPopup>
      </DatePicker>
    </LabelledField>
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
          <CalendarOpener label={label} />
        </div>
        <CalendarPopup anchor={box}>
          <RangeDays value={value} hint={hint} endHint={endHint} summarise={summarise} />
        </CalendarPopup>
      </DatePicker>
    </LabelledField>
  );
}
