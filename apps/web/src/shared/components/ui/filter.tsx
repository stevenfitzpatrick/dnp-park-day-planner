import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import { SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";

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
