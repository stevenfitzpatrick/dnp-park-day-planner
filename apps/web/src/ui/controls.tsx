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
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
} from "@ui-sdk/react/drawer";
import { Field, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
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
import { Tabs, TabsList, TabsPanel, TabsTab, TabsTabIcon } from "@ui-sdk/react/tabs";
import { Textarea } from "@ui-sdk/react/textarea";
import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { Toggle, ToggleGroup, ToggleIcon } from "@ui-sdk/react/toggle";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  type LucideIcon,
  Mic,
  Plus,
  Search,
  SlidersHorizontal,
  Square,
  Star,
  X,
} from "lucide-react";
import { type FocusEvent, Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { focusOnMount } from "./focus.ts";

const toaster = createToaster({ duration: 6000 });

export const notify = (type: "success" | "error", title: string, description: string) => {
  toaster[type](title, { description });
};

export const notifyWithUndo = ({
  title,
  description,
  onUndo,
  instead,
}: {
  title: string;
  description: string;
  onUndo: () => void;
  instead?: { label: string; onPress: () => void };
}) => {
  toaster.success(title, {
    id: "undo",
    description,
    action: { label: "Undo", onAction: () => onUndo() },
    ...(instead && { cancel: { label: instead.label, onCancel: () => instead.onPress() } }),
  });
};

const noticeButton =
  "min-h-[44px] shrink-0 whitespace-nowrap rounded-full border border-field px-4 font-semibold text-accent hover:bg-paper";

export function Notices() {
  return (
    <ToastRegion toaster={toaster} className="notices">
      {({ type, action, cancel }) => (
        <Toast className="notice flex flex-wrap items-center gap-x-3 rounded-3xl border border-line bg-surface py-2 pr-2 pl-4 text-ink shadow-lg">
          {type === "success" ? (
            <Check aria-hidden="true" size={22} className="shrink-0 text-accent" />
          ) : (
            <CircleAlert aria-hidden="true" size={22} className="shrink-0 text-bad" />
          )}
          <div className="wrap-anywhere min-w-0 flex-1">
            <ToastTitle className="font-semibold" />
            <ToastDescription className="text-muted text-sm" />
          </div>
          {action && (
            <div
              className={cancel ? "order-last flex basis-full gap-2 pt-1 pr-2 pb-2" : "contents"}
            >
              {cancel && (
                <ToastClose
                  {...(cancel.onCancel && { action: cancel.onCancel })}
                  className={`${noticeButton} flex-1`}
                >
                  {cancel.label}
                </ToastClose>
              )}
              <ToastAction className={`${noticeButton} ${cancel ? "flex-1" : ""}`} />
            </div>
          )}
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
    "border border-transparent bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill hover:to-accent",
  secondary: "border border-field bg-surface text-ink hover:bg-paper",
  onNight:
    "border border-white/70 text-white press-on-fill hover:bg-white/15 focus-visible:outline-sun",
  quiet: "text-accent underline decoration-current/50 underline-offset-4 hover:decoration-current",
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
  onNight: "text-white press-on-fill hover:bg-white/15 focus-visible:outline-sun",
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

export function WholeRowButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <SdkButton
      aria-label={label}
      onClick={onPress}
      className="grid size-[44px] shrink-0 place-items-center rounded-full text-accent after:absolute after:inset-0 hover:bg-paper"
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

export function AddToggle({
  name,
  pressed,
  onPress,
}: {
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
      className="group grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
    >
      <ToggleIcon className="grid size-[32px] place-items-center rounded-full border-2 border-current group-data-pressed:border-good group-data-pressed:bg-good group-data-pressed:text-surface">
        <Plus size={20} strokeWidth={2.4} className="group-data-pressed:hidden" />
        <Check size={20} strokeWidth={3} className="hidden group-data-pressed:block" />
      </ToggleIcon>
    </Toggle>
  );
}

export function TabBarAdd({ onPress }: { onPress: () => void }) {
  return (
    <SdkButton
      aria-label="Add to your day"
      onClick={onPress}
      className="grid size-[50px] place-items-center rounded-full bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill"
    >
      <Plus aria-hidden="true" size={26} strokeWidth={2.4} />
    </SdkButton>
  );
}

export function RowButton({
  onPress,
  className = "",
  children,
}: {
  onPress: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <SdkButton
      onClick={onPress}
      className={`card-row min-h-[44px] whitespace-normal rounded-xl text-left hover:bg-paper ${className}`}
    >
      {children}
    </SdkButton>
  );
}

export function DoneFold({
  startOpen,
  pictures,
  title,
  children,
}: {
  startOpen: boolean;
  pictures: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <Collapsible defaultOpen={startOpen}>
      <CollapsibleTrigger className="group flex min-h-[44px] w-full items-center gap-3 rounded-2xl bg-good-soft px-4 py-1.5 text-left font-semibold text-good">
        {pictures}
        <span className="min-w-0 flex-1">{title}</span>
        <ChevronDown
          aria-hidden="true"
          size={20}
          className="shrink-0 motion-safe:transition-transform group-data-open:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsiblePanel className="-mx-2 h-(--collapsible-panel-height) overflow-hidden data-ending-style:h-0 data-starting-style:h-0 motion-safe:transition-[height] motion-safe:duration-200">
        <div className="px-2 pt-1">{children}</div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export function AccountButton({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <SdkButton
      onClick={onPress}
      className="grid min-h-[44px] min-w-[44px] shrink-0 place-content-center justify-items-center gap-0.5 rounded-full text-white press-on-fill hover:bg-white/15 focus-visible:outline-sun desk:min-h-12 desk:border desk:border-white/70 desk:px-3"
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
        className="z-50 w-[min(24rem,calc(100vw-24px))] rounded-3xl border border-line bg-surface p-card text-ink shadow-scene outline-none popover-motion"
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
  level = "h3",
  sections,
}: {
  label: string;
  startOpen: boolean;
  level?: "h3" | "h4";
  sections: {
    id: string;
    title: string;
    icon?: ReactNode;
    summary: ReactNode;
    content: ReactNode;
  }[];
}) {
  const [first] = sections;
  const Heading = level;
  return (
    <Accordion multiple aria-label={label} defaultValue={startOpen && first ? [first.id] : []}>
      {sections.map(({ id, title, icon, summary, content }) => (
        <AccordionItem key={id} value={id} className="border-line border-t first:border-t-0">
          <AccordionHeader render={<Heading />}>
            <AccordionTrigger className="group flex card-row min-h-[44px] items-center justify-between gap-4 rounded-xl py-2.5 text-left">
              {icon}
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-lg leading-snug">{title}</span>{" "}
                <span className="block text-muted text-sm">{summary}</span>
              </span>
              <ChevronDown
                aria-hidden="true"
                size={22}
                className="shrink-0 text-accent motion-safe:transition-transform group-data-open:rotate-180"
              />
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel className="-mx-2 h-(--accordion-panel-height) overflow-hidden data-ending-style:h-0 data-starting-style:h-0 motion-safe:transition-[height] motion-safe:duration-200">
            <div className="px-2 pt-0.5 pb-3">{content}</div>
          </AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function FoldingParts({
  label,
  startOpen,
  parts,
}: {
  label: string;
  startOpen: string[];
  parts: { id: string; title: string; count: string; preview: string; content: ReactNode }[];
}) {
  return (
    <Accordion multiple hiddenUntilFound aria-label={label} defaultValue={startOpen}>
      {parts.map(({ id, title, count, preview, content }) => (
        <AccordionItem key={id} value={id} className="border-line border-t first:border-t-0">
          <AccordionHeader>
            <AccordionTrigger className="group flex card-row min-h-[56px] items-center gap-4 rounded-xl py-2 text-left">
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-accent text-lg">{title}</span>{" "}
                  <span className="whitespace-nowrap text-muted text-sm">{count}</span>
                </span>{" "}
                <span className="block text-muted text-sm group-data-open:hidden">{preview}</span>
              </span>
              <ChevronDown
                aria-hidden="true"
                size={20}
                className="shrink-0 text-accent motion-safe:transition-transform group-data-open:rotate-180"
              />
            </AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel className="h-(--accordion-panel-height) overflow-hidden data-ending-style:h-0 data-starting-style:h-0 motion-safe:transition-[height] motion-safe:duration-200">
            {content}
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
        className="star-switch relative h-[36px] w-[68px] shrink-0 rounded-full outline-offset-2 after:absolute after:-inset-[5px]"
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
export const fieldLabel = "flex-1 basis-20 font-medium";

const toggleClass =
  "min-h-11 rounded-full border border-field bg-surface px-4 text-sm data-pressed:border-accent data-pressed:bg-accent data-pressed:text-on-accent data-pressed:ring-on-fill forced-colors:data-pressed:bg-[Highlight] forced-colors:data-pressed:text-[HighlightText]";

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
  options: readonly { id: T; name: string; shortName?: string; icon: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="@container">
      <ToggleGroup
        aria-label={label}
        deselectable={false}
        value={[value]}
        onValueChange={([id]) => {
          const option = options.find((o) => o.id === id);
          if (option) onChange(option.id);
        }}
        className="ticket-group flex flex-wrap gap-1.5 @min-[30rem]:gap-2"
      >
        {options.map(({ id, name, shortName, icon: Icon }) => (
          <Toggle
            key={id}
            value={id}
            {...(shortName && { "aria-label": name })}
            className="ticket data-pressed:ring-on-fill flex min-h-[60px] flex-1 basis-[4rem] items-center gap-1 rounded-lg px-2 py-2 text-left font-semibold text-[0.8125rem] leading-tight @min-[30rem]:gap-3 @min-[30rem]:px-4 @min-[30rem]:text-base"
          >
            <ToggleIcon className="shrink-0">
              <Icon className="size-[16px] @min-[20rem]:size-[18px] @min-[30rem]:size-[24px]" />
            </ToggleIcon>
            <span className="flex min-w-0 flex-1 items-center self-stretch border-current border-l-2 border-dashed pl-1 @min-[30rem]:pl-3">
              {shortName ? (
                <>
                  <span className="full-name">{name}</span>
                  <span className="short-name">{shortName}</span>
                </>
              ) : (
                name
              )}
            </span>
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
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
      <AlertDialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <AlertDialogContent className="fixed inset-0 m-auto dialog-motion h-fit w-[min(26rem,calc(100vw-32px))] space-y-3 rounded-3xl border border-line bg-surface p-card text-ink">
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
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className="fixed inset-0 m-auto dialog-motion h-fit max-h-[calc(100dvh-32px)] w-[min(26rem,calc(100vw-32px))] space-y-3 rounded-scroller rounded-3xl border border-line bg-surface p-card text-ink outline-none"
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

type SheetProps = {
  title: string;
  intro: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

const sheetHeading = (title: ReactNode, intro: string, close: ReactNode) => (
  <div className="flex items-start gap-3 px-card pb-3">
    <div className="min-w-0 flex-1">
      {title}
      <p className="text-muted">{intro}</p>
    </div>
    {close}
  </div>
);
const sheetTitleClass = "font-bold text-title text-xl leading-tight";
const sheetCloseClass =
  "-mt-1.5 -mr-1.5 grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper";
const sheetClose = <X aria-hidden="true" size={22} />;

export function BottomSheet({ title, intro, open, onOpenChange, children }: SheetProps) {
  return (
    <Drawer open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DrawerBackdrop className="bg-black/60" />
      <DrawerContent
        initialFocus="content"
        className="flex h-[min(42rem,88dvh)] w-full flex-col rounded-t-[28px] bg-surface text-ink outline-none after:absolute after:inset-x-0 after:top-full after:h-[50dvh] after:bg-surface"
      >
        <span
          aria-hidden="true"
          className="mx-auto mt-2 mb-3 h-[4px] w-[36px] shrink-0 rounded-full bg-line"
        />
        {sheetHeading(
          <DrawerTitle className={sheetTitleClass}>{title}</DrawerTitle>,
          intro,
          <DrawerClose aria-label="Close" className={sheetCloseClass}>
            {sheetClose}
          </DrawerClose>,
        )}
        {children}
      </DrawerContent>
    </Drawer>
  );
}

export function TallDialog({ title, intro, open, onOpenChange, children }: SheetProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className="fixed inset-0 m-auto dialog-motion flex h-[min(42rem,calc(100dvh-32px))] w-[min(32rem,calc(100vw-32px))] flex-col overflow-hidden rounded-3xl border border-line bg-surface pt-5 text-ink outline-none"
      >
        {sheetHeading(
          <DialogTitle className={sheetTitleClass}>{title}</DialogTitle>,
          intro,
          <DialogClose aria-label="Close" className={sheetCloseClass}>
            {sheetClose}
          </DialogClose>,
        )}
        {children}
      </DialogContent>
    </Dialog>
  );
}

type PanelPage = { id: string; name: string; icon: LucideIcon; content: ReactNode };

const backToTop = ({ currentTarget }: { currentTarget: Element }) => {
  const panel = currentTarget.closest("dialog, [role=dialog]");
  if (panel) panel.scrollTop = 0;
};

export function PagedPanelLink({
  title,
  intro,
  picture,
  trigger,
  triggerClass,
  pages,
  keepsHeight = false,
  className = "",
  children,
}: {
  title: string;
  intro: string;
  picture: ReactNode;
  trigger: ReactNode;
  triggerClass: string;
  pages: PanelPage[];
  keepsHeight?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const [first] = pages;
  if (!first) return null;
  const hasTabs = pages.length > 1;
  return (
    <Dialog>
      <DialogTrigger className={triggerClass}>{trigger}</DialogTrigger>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className={`fixed inset-0 m-auto dialog-motion max-h-[calc(100dvh-32px)] w-[min(30rem,calc(100vw-24px))] rounded-scroller rounded-3xl border border-line bg-surface text-ink outline-none tall:scroll-pt-36 ${hasTabs || keepsHeight ? "scrollbar-gutter-stable h-[52rem]" : "h-fit"} ${className}`}
      >
        <Tabs defaultValue={first.id}>
          <div className="tall:sticky top-0 z-10 bg-(image:--panel-top) bg-surface pt-[16px] pr-[calc(var(--spacing-card)-var(--scrollbar-space))] pl-card">
            <div className={`flex items-start gap-3 pb-3 ${hasTabs ? "" : "border-line border-b"}`}>
              {picture}
              <div className="min-w-0 flex-1">
                <DialogTitle className="text-balance font-bold text-2xl text-title leading-tight">
                  {title}
                </DialogTitle>
                <p className="text-muted">{intro}</p>
              </div>
              <DialogClose
                aria-label="Close"
                className="-mt-1.5 -mr-1.5 desk:-mr-2.5 grid size-[44px] shrink-0 place-items-center rounded-full text-accent hover:bg-paper"
              >
                <X aria-hidden="true" size={22} />
              </DialogClose>
            </div>
            {hasTabs && (
              <TabsList
                aria-label={title}
                className="@container flex flex-wrap border-line border-b"
              >
                {pages.map(({ id, name, icon: Icon }) => (
                  <TabsTab
                    key={id}
                    value={id}
                    onClick={backToTop}
                    className="relative -mb-px flex min-h-[48px] flex-auto @min-[17.5rem]:flex-row flex-col items-center justify-center @min-[17.5rem]:gap-1.5 gap-0.5 whitespace-nowrap rounded-lg px-1.5 @max-[17.5rem]:py-1.5 text-muted -outline-offset-7 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] hover:text-ink data-selected:after:bg-accent data-selected:font-semibold data-selected:text-accent"
                  >
                    <TabsTabIcon className="shrink-0">
                      <Icon aria-hidden="true" size={18} />
                    </TabsTabIcon>
                    <span
                      data-label={name}
                      className="before:invisible before:block before:h-0 before:overflow-hidden before:font-semibold before:content-[attr(data-label)]"
                    >
                      {name}
                    </span>
                  </TabsTab>
                ))}
              </TabsList>
            )}
          </div>
          <div className="pt-6 pr-[calc(var(--spacing-card)-var(--scrollbar-space))] pb-[20px] pl-card">
            {hasTabs
              ? pages.map(({ id, content }) => (
                  <TabsPanel key={id} value={id}>
                    {content}
                  </TabsPanel>
                ))
              : first.content}
            {children}
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function PanelContent({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className="fixed inset-0 m-auto dialog-motion h-fit max-h-[calc(100dvh-32px)] w-[min(28rem,calc(100vw-32px))] rounded-scroller border border-line bg-surface p-card text-ink outline-none rounded-3xl"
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

export function SearchField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field className="relative">
      <FieldLabel className="sr-only">{label}</FieldLabel>
      <Search
        aria-hidden="true"
        size={20}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-accent"
      />
      <Input
        type="search"
        enterKeyHint="search"
        placeholder={label}
        value={value}
        maxLength={60}
        autoComplete="off"
        onValueChange={(next) => onChange(next)}
        className="min-h-12 w-full rounded-full border border-field bg-surface pr-3 pl-11 placeholder:text-muted placeholder:opacity-100"
      />
    </Field>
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
          className={`${popupBox} max-h-[min(26rem,var(--available-height))] min-w-(--anchor-width) max-w-[calc(100vw-24px)] rounded-scroller overscroll-contain p-[8px] data-[presentation=sheet]:max-h-[75dvh] data-[presentation=sheet]:max-w-none`}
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

const roundButton = "grid size-[44px] shrink-0 place-items-center rounded-full";
const filledRound = `${roundButton} bg-accent bg-linear-to-r from-accent to-accent-end text-on-accent ring-on-fill`;

/** Where someone types or says what they want. Enter sends, and Shift with Enter starts a line. */
export function Composer({
  label,
  value,
  onChange,
  onSend,
  isBusy,
  onStop,
  onTalk,
  isListening = false,
  startIcon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  isBusy: boolean;
  onStop: () => void;
  onTalk: () => void;
  isListening?: boolean;
  startIcon?: ReactNode;
}) {
  const send = () => {
    const text = value.trim();
    if (!text || isBusy) return;
    onChange("");
    onSend(text);
  };
  return (
    <Field className="flex items-end gap-0.5 rounded-[27px] border border-field bg-paper p-[3px] pl-4 has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-focus">
      <FieldLabel className="sr-only">{label}</FieldLabel>
      {startIcon && <span className="grid h-[46px] place-items-center pr-2">{startIcon}</span>}
      <Textarea
        autoResize
        rows={1}
        submitShortcut="enter"
        onSubmit={send}
        enterKeyHint="send"
        placeholder={isListening ? "Listening" : label}
        value={value}
        maxLength={400}
        onValueChange={(next) => onChange(next)}
        className="max-h-[7.5rem] min-h-[46px] min-w-0 flex-1 resize-none bg-transparent py-[11px] leading-[24px] outline-none placeholder:text-muted placeholder:opacity-100"
      />
      <SdkButton
        aria-label={isListening ? "Stop listening" : "Say it instead"}
        onClick={onTalk}
        className={`${roundButton} my-px hover:bg-surface ${isListening ? "bg-surface text-title" : "text-accent"}`}
      >
        {isListening ? (
          <Square aria-hidden="true" size={18} className="fill-current" />
        ) : (
          <Mic aria-hidden="true" size={22} />
        )}
      </SdkButton>
      {isBusy ? (
        <SdkButton aria-label="Stop" onClick={onStop} className={`${filledRound} my-px`}>
          <Square aria-hidden="true" size={16} className="fill-current" />
        </SdkButton>
      ) : (
        value.trim() && (
          <SdkButton aria-label="Send" onClick={send} className={`${filledRound} my-px`}>
            <ArrowUp aria-hidden="true" size={22} strokeWidth={2.4} />
          </SdkButton>
        )
      )}
    </Field>
  );
}

/** Looks like the box it opens, so the sheet appears to grow out of it. */
export function AskBar({
  label,
  icon,
  onOpen,
  onTalk,
}: {
  label: string;
  icon: ReactNode;
  onOpen: () => void;
  onTalk: () => void;
}) {
  return (
    <div className="flex items-center rounded-full border border-field bg-paper p-[3px]">
      <SdkButton
        onClick={onOpen}
        className="flex min-h-[46px] min-w-0 flex-1 items-center gap-2.5 rounded-full pl-3.5 text-left text-muted"
      >
        {icon} {label}
      </SdkButton>
      <SdkButton
        aria-label="Say it instead"
        onClick={onTalk}
        className={`${roundButton} text-accent hover:bg-surface`}
      >
        <Mic aria-hidden="true" size={22} />
      </SdkButton>
    </div>
  );
}

const chipClass =
  "inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-field bg-surface px-4 font-semibold text-[0.9375rem] text-ink hover:bg-paper [&_svg]:shrink-0 [&_svg]:text-accent";

export function Chip({ onPress, children }: { onPress: () => void; children: ReactNode }) {
  return (
    <SdkButton onClick={onPress} className={chipClass}>
      {children}
    </SdkButton>
  );
}

export function ChipToggles<T extends string>({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: readonly { id: T; name: string; icon: LucideIcon }[];
  selected: T[];
  onChange: (ids: T[], pressed: T | undefined) => void;
}) {
  return (
    <ToggleGroup
      multiple
      aria-label={label}
      value={selected}
      onValueChange={(ids) => {
        const chosen = options.map(({ id }) => id).filter((id) => ids.includes(id));
        onChange(
          chosen,
          chosen.find((id) => !selected.includes(id)),
        );
      }}
      className="flex flex-wrap gap-2"
    >
      {options.map(({ id, name, icon: Icon }) => (
        <Toggle
          key={id}
          value={id}
          className={`${chipClass} data-pressed:border-accent data-pressed:bg-accent/15 data-pressed:text-accent`}
        >
          <Icon aria-hidden="true" size={18} /> {name}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

/** A quiet line that opens to show what was looked up. */
export function TraceFold({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Collapsible className="min-w-0">
      <CollapsibleTrigger className="group -mx-1 flex min-h-[44px] max-w-full items-center gap-2 rounded-lg px-1 text-left text-muted text-sm hover:text-ink">
        {title}
        <ChevronRight
          aria-hidden="true"
          size={16}
          className="shrink-0 motion-safe:transition-transform group-data-open:rotate-90"
        />
      </CollapsibleTrigger>
      <CollapsiblePanel className="h-(--collapsible-panel-height) overflow-hidden data-ending-style:h-0 data-starting-style:h-0 motion-safe:transition-[height] motion-safe:duration-200">
        <div className="mb-2 ml-[7px] border-line border-l pl-4 text-muted text-sm">{children}</div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export const jumpToLatest = (
  <SdkButton
    aria-label="Jump to the latest"
    className="absolute bottom-2 left-1/2 grid size-[44px] -translate-x-1/2 place-items-center rounded-full border border-field bg-surface text-accent shadow-lg data-[active=false]:pointer-events-none data-[active=false]:opacity-0 motion-safe:transition-opacity"
  >
    <ArrowDown aria-hidden="true" size={20} />
  </SdkButton>
);

/** Sits beside the page on a wide screen, so the page stays in use. */
export function SidePanel({ title, intro, open, onOpenChange, children }: SheetProps) {
  return (
    <Dialog open={open} modal={false} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent
        initialFocus="content"
        className="fixed inset-y-0 right-0 left-auto z-30 m-0 flex h-dvh max-h-none w-[25rem] flex-col border-line border-l bg-surface pt-5 text-ink shadow-scene outline-none dialog-motion"
      >
        {sheetHeading(
          <DialogTitle className={sheetTitleClass}>{title}</DialogTitle>,
          intro,
          <DialogClose aria-label="Close" className={sheetCloseClass}>
            {sheetClose}
          </DialogClose>,
        )}
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function WideDialog({ title, intro, open, onOpenChange, children }: SheetProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop className="fixed inset-0 m-0 bg-black/60 dim-motion" />
      <DialogContent
        initialFocus="content"
        className="fixed inset-0 m-auto dialog-motion flex h-[min(44rem,calc(100dvh-48px))] w-[min(64rem,calc(100vw-48px))] flex-col overflow-hidden rounded-3xl border border-line bg-surface pt-5 text-ink outline-none"
      >
        {sheetHeading(
          <DialogTitle className={sheetTitleClass}>{title}</DialogTitle>,
          intro,
          <DialogClose aria-label="Close" className={sheetCloseClass}>
            {sheetClose}
          </DialogClose>,
        )}
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function FullScreen({
  title,
  open,
  onOpenChange,
  start,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  start: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent
        initialFocus="content"
        className="talk-sky dialog-motion fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none flex-col overflow-y-auto text-white outline-none"
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <div className="flex shrink-0 items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))]">
          {start}
          <DialogClose
            aria-label="Close"
            className="grid size-[48px] place-items-center rounded-full press-on-fill hover:bg-white/15 focus-visible:outline-sun"
          >
            <X aria-hidden="true" size={24} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function TalkButton({ onPress }: { onPress: () => void }) {
  return (
    <SdkButton aria-label="Talk to your day helper" onClick={onPress} className="talk-button">
      <Mic aria-hidden="true" size={26} />
    </SdkButton>
  );
}
