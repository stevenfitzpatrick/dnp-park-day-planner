import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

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
