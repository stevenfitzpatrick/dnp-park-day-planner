import { Toggle, ToggleGroup, ToggleIcon } from "@ui-sdk/react/toggle";
import { Check, type LucideIcon } from "lucide-react";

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

const stackedTicket = {
  ticket:
    "@max-[19rem]:min-h-[76px] @max-[19rem]:flex-col @max-[19rem]:gap-0 @max-[19rem]:px-1 @max-[19rem]:py-1 @max-[19rem]:text-center @max-[19rem]:text-xs",
  icon: "@max-[19rem]:flex @max-[19rem]:flex-1 @max-[19rem]:basis-0 @max-[19rem]:items-center",
  name: "@max-[19rem]:basis-0 @max-[19rem]:justify-center @max-[19rem]:border-t-2 @max-[19rem]:border-l-0 @max-[19rem]:pl-0",
};

export function TicketChoice<T extends string>({
  label,
  options,
  value,
  onChange,
  stacks = false,
}: {
  label: string;
  options: readonly { id: T; name: string; shortName?: string; icon: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
  stacks?: boolean;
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
            className={`ticket data-pressed:ring-on-fill flex min-h-[60px] flex-1 basis-[4rem] items-center gap-1 rounded-lg px-2 py-2 text-left font-semibold text-[0.8125rem] leading-tight @min-[30rem]:gap-3 @min-[30rem]:px-4 @min-[30rem]:text-base ${stacks ? stackedTicket.ticket : ""}`}
          >
            <ToggleIcon className={`shrink-0 ${stacks ? stackedTicket.icon : ""}`}>
              <Icon className="size-[16px] @min-[20rem]:size-[18px] @min-[30rem]:size-[24px]" />
            </ToggleIcon>
            <span
              className={`flex min-w-0 flex-1 items-center self-stretch border-current border-l-2 border-dashed pl-1 @min-[30rem]:pl-3 ${stacks ? stackedTicket.name : ""}`}
            >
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

export function TicketList({
  label,
  describedBy,
  options,
  selected,
  onChange,
}: {
  label: string;
  describedBy: string;
  options: readonly { id: string; name: string; icon: LucideIcon }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  return (
    <ToggleGroup
      multiple
      orientation="vertical"
      aria-label={label}
      aria-describedby={describedBy}
      value={selected}
      onValueChange={(ids) => onChange([...ids])}
      className="@container grid grid-cols-1 gap-3"
    >
      {options.map(({ id, name, icon: Icon }) => (
        <Toggle
          key={id}
          value={id}
          className="ticket group data-pressed:ring-on-fill flex min-w-0 min-h-[84px] items-center gap-3 rounded-lg px-5 py-2 text-left font-bold text-lg leading-tight"
        >
          <ToggleIcon className="@max-[12rem]:hidden shrink-0">
            <Icon size={34} />
          </ToggleIcon>
          <span className="flex min-w-0 flex-1 items-center self-stretch wrap-anywhere border-current border-l-2 border-dashed pl-4 @max-[12rem]:border-l-0 @max-[12rem]:pl-0">
            {name}
          </span>
          <ToggleIcon className="grid size-[28px] shrink-0 place-items-center rounded-full border-2 border-current">
            <Check size={18} strokeWidth={3} className="hidden group-data-pressed:block" />
          </ToggleIcon>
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
