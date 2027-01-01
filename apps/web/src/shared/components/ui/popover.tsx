import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@ui-sdk/react/popover";
import type { ReactNode } from "react";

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
