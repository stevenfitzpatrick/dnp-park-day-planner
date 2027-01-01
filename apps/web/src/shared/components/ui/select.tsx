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
import { Check, ChevronDown } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { inputBox, LabelledField, popupBox } from "./field.tsx";

type Option<T extends string> = { id: T; name: string; group?: string; icon?: ReactNode };

const toItem = ({ id, name }: Option<string>) => ({ value: id, label: name });

function SelectOption({ id, name, icon }: Option<string>) {
  return (
    <SelectItem
      value={id}
      className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[15px] px-3 outline-none data-highlighted:bg-paper data-selected:font-bold data-highlighted:outline-2 data-highlighted:outline-focus data-highlighted:-outline-offset-2"
    >
      {icon && <SelectItemIcon className="shrink-0">{icon}</SelectItemIcon>}
      <span className="flex-1">{name}</span>
      <SelectItemIndicator className="text-accent">
        <Check aria-hidden="true" size={18} />
      </SelectItemIndicator>
    </SelectItem>
  );
}

type SelectBoxProps<T extends string> = {
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  align?: "start" | "end";
  label?: string;
  placeholder?: string;
  describedBy?: string | undefined;
  keepsWidth?: boolean;
};

export function SelectBox<T extends string>({
  value,
  options,
  onChange,
  align = "end",
  label,
  placeholder,
  describedBy,
  keepsWidth = false,
}: SelectBoxProps<T>) {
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
    <Select
      presentation="auto"
      items={items}
      value={placeholder && !value ? null : value}
      {...(placeholder && { placeholder })}
      onValueChange={(next) => {
        const option = options.find((o) => o.id === next);
        if (option) onChange(option.id);
      }}
    >
      <SelectTrigger
        {...(label && { "aria-label": label })}
        {...(describedBy && { "aria-describedby": describedBy, "aria-invalid": true })}
        className={`${inputBox} inline-flex items-center justify-between gap-2 py-1 pr-2 pl-3 text-left ${keepsWidth ? "min-w-[4.25rem] tabular-nums" : ""}`}
      >
        {options.some((option) => option.icon) && <SelectValueIcon className="shrink-0" />}
        <SelectValue />
        <ChevronDown aria-hidden="true" size={18} className="shrink-0 text-accent" />
      </SelectTrigger>
      <SelectContent
        align={align}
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
  );
}

export function SelectField<T extends string>({
  label,
  hideLabel = false,
  labelAbove = false,
  error,
  ...box
}: {
  label: string;
  hideLabel?: boolean;
  labelAbove?: boolean;
  value: T;
  options: Option<T>[];
  error?: string | undefined;
  onChange: (value: T) => void;
}) {
  return (
    <LabelledField label={label} hideLabel={hideLabel} labelAbove={labelAbove} error={error}>
      <SelectBox {...box} align={labelAbove ? "start" : "end"} />
    </LabelledField>
  );
}
