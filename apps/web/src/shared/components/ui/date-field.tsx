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
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { type FocusEvent, type ReactNode, type SyntheticEvent, useMemo, useState } from "react";
import { LabelledField, popupBox, segmentedBox } from "./field.tsx";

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
  start,
  onStartChange: setStart,
}: {
  value: DateRange | null;
  hint: string;
  endHint: string;
  summarise: (range: DateRange) => string;
  start: string | undefined;
  onStartChange: (start: string | undefined) => void;
}) {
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
  const [start, setStart] = useState<string>();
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
          if (first && last) setStart(undefined);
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
          <RangeDays
            value={value}
            hint={hint}
            endHint={endHint}
            summarise={summarise}
            start={start}
            onStartChange={setStart}
          />
        </CalendarPopup>
      </DatePicker>
    </LabelledField>
  );
}
