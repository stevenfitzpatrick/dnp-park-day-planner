/**
 * The only file that imports UI SDK. It is in beta, so screens depend on these components and
 * a breaking release is a change to one file.
 */
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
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
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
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
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/react/number-input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover";
import {
  type ListData,
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIcon,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
  SelectValueIcon,
} from "@ui-sdk/react/select";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { TimeInput } from "@ui-sdk/react/time-input";
import {
  createToaster,
  Toast,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { Toggle, ToggleGroup, ToggleIcon } from "@ui-sdk/react/toggle";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  type LucideIcon,
  Minus,
  Plus,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import {
  type FocusEvent,
  Fragment,
  type ReactNode,
  type SyntheticEvent,
  useMemo,
  useState,
} from "react";
import { Link } from "react-router";
import { focusOnMount } from "./focus.ts";

const toaster = createToaster({ duration: 6000 });

export const notify = (type: "success" | "error", title: string, description: string) => {
  toaster[type](title, { description });
};

export function Notices() {
  return (
    <ToastRegion toaster={toaster} className="notices">
      {({ type }) => (
        <Toast className="notice flex items-center gap-3 rounded-3xl border border-line bg-surface py-2 pr-2 pl-4 text-ink shadow-lg">
          {type === "success" ? (
            <Check aria-hidden="true" size={22} className="shrink-0 text-accent" />
          ) : (
            <CircleAlert aria-hidden="true" size={22} className="shrink-0 text-bad" />
          )}
          <div className="wrap-anywhere min-w-0 flex-1">
            <ToastTitle className="font-semibold" />
            <ToastDescription className="text-muted text-sm" />
          </div>
          <ToastClose
            aria-label="Close"
            className="grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
          >
            <X aria-hidden="true" size={20} />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}

const buttonStyles = {
  primary:
    "border border-transparent bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent hover:to-accent",
  secondary: "border border-field bg-surface text-ink hover:bg-paper",
  onNight: "border border-white/70 text-white hover:bg-white/15 focus-visible:outline-sun",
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

export function ButtonLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link viewTransition to={to} className={buttonClass("secondary")}>
      {children}
    </Link>
  );
}

const iconButtonStyles = {
  onNight: "text-white hover:bg-white/15 focus-visible:outline-sun",
  onCard: "text-accent hover:bg-paper",
};

const iconButtonClass = (variant: keyof typeof iconButtonStyles) =>
  `grid size-[44px] shrink-0 place-items-center rounded-full ${iconButtonStyles[variant]}`;

export function IconButton({
  label,
  variant = "onNight",
  takesFocus = false,
  onPress,
  children,
}: {
  label: string;
  variant?: keyof typeof iconButtonStyles;
  takesFocus?: boolean;
  onPress: (button: Element) => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      ref={takesFocus ? focusOnMount : undefined}
      aria-label={label}
      title={label}
      onClick={(event) => onPress(event.currentTarget)}
      className={iconButtonClass(variant)}
    >
      {children}
    </SdkButton>
  );
}

const burst = Array.from({ length: 11 }, (_, i) => {
  const angle = (2 * Math.PI * i) / 11;
  const distance = 24 + ((i * 7) % 16);
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: 0.3 + (i % 3) * 0.12,
  };
});
const STAR = "M0-10 2.6-3.3 9.7-3.1 4.2 1.4 6.1 8.3 0 4.3-6.1 8.3-4.2 1.4-9.7-3.1-2.6-3.3Z";

export function FavouriteToggle({
  name,
  pressed,
  celebrating,
  onCelebrated,
  onChange,
}: {
  name: string;
  pressed: boolean;
  /** Only while a ride has just been starred, so the others load quietly. */
  celebrating: boolean;
  onCelebrated: () => void;
  onChange: (pressed: boolean) => void;
}) {
  return (
    <Toggle
      aria-label={`Favourite ${name}`}
      pressed={pressed}
      onPressedChange={(next) => onChange(next)}
      onAnimationEnd={({ animationName }) => {
        if (animationName === "favourite-burst") onCelebrated();
      }}
      data-celebrating={celebrating}
      className="favourite-star relative grid size-[44px] shrink-0 place-items-center rounded-full text-field hover:bg-paper data-pressed:text-star"
    >
      <ToggleIcon className="grid">
        <Star size={26} strokeWidth={1.9} className="star fill-none" />
      </ToggleIcon>
      <span aria-hidden="true" className="shooting" />
      <svg aria-hidden="true" viewBox="-44 -44 88 88" className="burst">
        {burst.map(({ x, y, size }) => (
          <path key={x} d={STAR} transform={`translate(${x} ${y}) scale(${size})`} />
        ))}
      </svg>
    </Toggle>
  );
}

export function AccountButton({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <SdkButton
      onClick={onPress}
      className="grid min-h-[44px] min-w-[44px] shrink-0 place-content-center justify-items-center gap-0.5 rounded-full text-white hover:bg-white/15 focus-visible:outline-sun desk:min-h-12 desk:border desk:border-white/70 desk:px-3"
    >
      {children}
    </SdkButton>
  );
}

export function DetailsPopover({
  title,
  align = "start",
  triggerClass,
  trigger,
  children,
}: {
  title: string;
  align?: "start" | "end";
  triggerClass: string;
  trigger: ReactNode;
  children: ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger className={triggerClass}>{trigger}</PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={8}
        collisionPadding={12}
        className="z-50 w-[min(24rem,calc(100vw-24px))] rounded-3xl border border-line bg-surface p-[16px] text-ink shadow-scene outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
      >
        <PopoverTitle className="mb-3 font-bold text-title">{title}</PopoverTitle>
        {children}
      </PopoverContent>
    </Popover>
  );
}

export function FoldingList({
  label,
  startOpen,
  sections,
}: {
  label: string;
  startOpen: boolean;
  sections: {
    id: string;
    title: string;
    icon?: ReactNode;
    summary: ReactNode;
    content: ReactNode;
  }[];
}) {
  const [first] = sections;
  return (
    <Accordion multiple aria-label={label} defaultValue={startOpen && first ? [first.id] : []}>
      {sections.map(({ id, title, icon, summary, content }) => (
        <AccordionItem key={id} value={id} className="border-line border-t first:border-t-0">
          <AccordionHeader>
            <AccordionTrigger className="group flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl py-2.5 text-left">
              {icon}
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-lg leading-snug">{title}</span>{" "}
                <span className="mt-1 flex flex-wrap gap-1.5">{summary}</span>
              </span>
              <ChevronDown
                aria-hidden="true"
                size={22}
                className="shrink-0 text-accent motion-safe:transition-transform group-data-open:rotate-180"
              />
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel className="h-(--accordion-panel-height) overflow-hidden data-ending-style:h-0 data-starting-style:h-0 motion-safe:transition-[height] motion-safe:duration-200">
            <div className="pb-3">{content}</div>
          </AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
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
        className="star-switch relative h-[36px] w-[68px] shrink-0 rounded-full after:absolute after:-inset-[5px]"
      >
        <span aria-hidden="true" className="trails" />
        <SwitchThumb className="thumb">
          <Star aria-hidden="true" size={26} strokeWidth={1.9} className="star" />
        </SwitchThumb>
      </Switch>
    </Field>
  );
}

export const FilterArea = ({ children }: { children: ReactNode }) => (
  <Collapsible>{children}</Collapsible>
);

export function FilterButton({ chosen }: { chosen: number }) {
  return (
    <CollapsibleTrigger className="flex min-h-[44px] items-center gap-2 rounded-full border border-field px-3 font-semibold text-accent text-sm desk:px-4 hover:bg-paper data-open:border-accent data-open:bg-paper">
      <SlidersHorizontal aria-hidden="true" size={18} className="shrink-0 max-[24rem]:hidden" />
      {chosen > 0 ? `Filter (${chosen})` : "Filter"}
    </CollapsibleTrigger>
  );
}

export const FilterPanel = ({ children }: { children: ReactNode }) => (
  <CollapsiblePanel className="h-(--collapsible-panel-height) overflow-hidden data-ending-style:h-0 data-starting-style:h-0 motion-safe:transition-[height] motion-safe:duration-200">
    {children}
  </CollapsiblePanel>
);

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

const toggleClass =
  "min-h-11 rounded-full border border-field bg-surface px-4 text-sm data-pressed:border-accent data-pressed:bg-accent data-pressed:text-on-accent forced-colors:data-pressed:bg-[Highlight] forced-colors:data-pressed:text-[HighlightText]";

export function ToggleChoice<T extends string>({
  label,
  showLabel = false,
  options,
  value,
  onChange,
}: {
  label: string;
  showLabel?: boolean;
  options: readonly { id: T; name: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      {showLabel && (
        <p aria-hidden="true" className="font-medium">
          {label}
        </p>
      )}
      <ToggleGroup
        aria-label={label}
        deselectable={false}
        value={[value]}
        onValueChange={([id]) => {
          const option = options.find((o) => o.id === id);
          if (option) onChange(option.id);
        }}
        className="flex flex-wrap gap-2"
      >
        {options.map((option) => (
          <Toggle key={option.id} value={option.id} className={toggleClass}>
            {option.name}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function TicketChoice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; name: string; icon: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      deselectable={false}
      value={[value]}
      onValueChange={([id]) => {
        const option = options.find((o) => o.id === id);
        if (option) onChange(option.id);
      }}
      className="flex flex-wrap gap-1.5 desk:gap-2"
    >
      {options.map(({ id, name, icon: Icon }) => (
        <Toggle
          key={id}
          value={id}
          className="ticket flex min-h-[60px] flex-1 basis-[4rem] items-center gap-1 rounded-lg px-2 py-2 text-left font-semibold text-[0.8125rem] leading-tight desk:gap-3 desk:px-4 desk:text-base"
        >
          <ToggleIcon className="shrink-0">
            <Icon className="size-[16px] desk:size-[22px]" />
          </ToggleIcon>
          <span className="flex min-w-0 flex-1 items-center self-stretch border-current border-l-2 border-dashed pl-1 desk:pl-3">
            {name}
          </span>
        </Toggle>
      ))}
    </ToggleGroup>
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
        <Toggle key={option.id} value={option.id} className={toggleClass}>
          {option.name}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export function ConfirmButton({
  look = "text",
  label,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  look?: "text" | "icon";
  label: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        className={look === "icon" ? iconButtonClass("onCard") : buttonClass("quiet")}
      >
        {label}
      </AlertDialogTrigger>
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

export function GuideDialog({
  title,
  description,
  action,
  insteadOfOpening,
  children,
}: {
  title: string;
  description: string;
  action: ReactNode;
  insteadOfOpening: () => boolean;
  children: ReactNode;
}) {
  return (
    <Dialog
      onOpenChange={(open, details) => {
        if (open && insteadOfOpening()) details.cancel();
      }}
    >
      <DialogTrigger className={buttonClass("quiet")}>{title}</DialogTrigger>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60" />
      <DialogContent
        initialFocus="content"
        className="fixed inset-0 m-auto h-fit max-h-[calc(100dvh-32px)] w-[min(26rem,calc(100vw-32px))] space-y-3 overflow-y-auto rounded-3xl border border-line bg-surface p-[24px] text-ink outline-none"
      >
        <DialogTitle className="font-bold text-title text-xl">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        {children}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <DialogClose className={buttonClass("secondary")}>Close</DialogClose>
          {action}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Panel({
  title,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <PanelContent title={title}>{children}</PanelContent>
    </Dialog>
  );
}

export function PanelLink({
  title,
  label,
  spokenLabel,
  children,
}: {
  title: string;
  label: string;
  spokenLabel: string;
  children: ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={spokenLabel}
        className="-my-2.5 min-h-[44px] pr-3 text-left font-semibold text-accent text-sm underline underline-offset-4 hover:decoration-2"
      >
        {label}
      </DialogTrigger>
      <PanelContent title={title}>{children}</PanelContent>
    </Dialog>
  );
}

function PanelContent({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60" />
      <DialogContent
        initialFocus="content"
        className="fixed inset-0 m-auto h-fit max-h-[calc(100dvh-32px)] w-[min(28rem,calc(100vw-32px))] overflow-y-auto border border-line bg-surface p-[20px] text-ink outline-none desk:p-[24px] rounded-3xl"
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <DialogTitle className="pt-2 font-bold text-title text-xl">{title}</DialogTitle>
          <DialogClose
            aria-label="Close"
            className="-mr-2 grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
          >
            <X aria-hidden="true" size={22} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </>
  );
}

const inputBox =
  "min-h-[44px] min-w-0 max-w-full rounded-lg border border-field bg-surface group-data-invalid/field:border-2 group-data-invalid/field:border-bad";

const popupBox =
  "z-50 border border-line bg-surface text-ink shadow-scene outline-none [--sheet-backdrop:rgb(0_0_0/0.6)] data-[presentation=popover]:rounded-3xl data-[presentation=sheet]:rounded-t-3xl data-[presentation=sheet]:pb-[max(24px,env(safe-area-inset-bottom))]";

type InputProps = {
  label: string;
  value: string;
  error?: string | undefined;
  onChange: (value: string) => void;
};

const segmentedBox = `${inputBox} flex items-center tabular-nums focus-within:outline-2 focus-within:outline-focus focus-within:outline-offset-2`;

function LabelledField({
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
              className="h-[44px] cursor-pointer rounded-full text-center align-middle text-[clamp(16px,1rem,20px)] tabular-nums hover:bg-paper data-outside:text-muted data-disabled:cursor-default data-range-middle:rounded-none data-range-middle:bg-accent/15 data-range-end:bg-accent data-range-start:bg-accent data-today:font-bold data-range-end:text-on-accent data-range-start:text-on-accent data-disabled:opacity-40 data-today:underline data-today:underline-offset-4 forced-colors:data-range-end:bg-[Highlight] forced-colors:data-range-start:bg-[Highlight]"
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

type Option<T extends string> = { id: T; name: string; group?: string; icon?: ReactNode };

const toItem = ({ id, name }: Option<string>) => ({ value: id, label: name });

function SelectOption({ id, name, icon }: Option<string>) {
  return (
    <SelectItem
      value={id}
      className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl px-3 outline-none data-highlighted:bg-paper data-selected:font-bold data-highlighted:outline-2 data-highlighted:outline-focus data-highlighted:-outline-offset-2"
    >
      {icon && <SelectItemIcon className="shrink-0">{icon}</SelectItemIcon>}
      <span className="flex-1">{name}</span>
      <SelectItemIndicator className="text-accent">
        <Check aria-hidden="true" size={18} />
      </SelectItemIndicator>
    </SelectItem>
  );
}

export function SelectField<T extends string>({
  label,
  hideLabel = false,
  labelAbove = false,
  value,
  options,
  error,
  onChange,
}: {
  label: string;
  hideLabel?: boolean;
  labelAbove?: boolean;
  value: T;
  options: Option<T>[];
  error?: string | undefined;
  onChange: (value: T) => void;
}) {
  const groups = [...new Set(options.map((option) => option.group))].map((name) => ({
    name,
    options: options.filter((option) => option.group === name),
  }));
  const items = groups.flatMap((group): ListData[number][] =>
    group.name
      ? [{ type: "group", label: group.name, items: group.options.map(toItem) }]
      : group.options.map(toItem),
  );
  return (
    <LabelledField label={label} hideLabel={hideLabel} labelAbove={labelAbove} error={error}>
      <Select
        presentation="auto"
        items={items}
        value={value}
        onValueChange={(next) => {
          const option = options.find((o) => o.id === next);
          if (option) onChange(option.id);
        }}
      >
        <SelectTrigger
          className={`${inputBox} inline-flex items-center justify-between gap-2 py-1 pr-2 pl-3 text-left`}
        >
          {options.some((option) => option.icon) && <SelectValueIcon className="shrink-0" />}
          <SelectValue />
          <ChevronDown aria-hidden="true" size={18} className="shrink-0 text-accent" />
        </SelectTrigger>
        <SelectContent
          align={labelAbove ? "start" : "end"}
          sideOffset={8}
          collisionPadding={12}
          className={`${popupBox} max-h-[min(26rem,var(--available-height))] min-w-(--anchor-width) max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain p-[8px] data-[presentation=sheet]:max-h-[75dvh] data-[presentation=sheet]:max-w-none`}
        >
          {groups.map((group) =>
            group.name ? (
              <SelectGroup key={group.name}>
                <SelectGroupLabel className="px-3 pt-3 pb-1 font-bold text-sm text-title">
                  {group.name}
                </SelectGroupLabel>
                {group.options.map((option) => (
                  <SelectOption key={option.id} {...option} />
                ))}
              </SelectGroup>
            ) : (
              <Fragment key="ungrouped">
                {group.options.map((option) => (
                  <SelectOption key={option.id} {...option} />
                ))}
              </Fragment>
            ),
          )}
        </SelectContent>
      </Select>
    </LabelledField>
  );
}
