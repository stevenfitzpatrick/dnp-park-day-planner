import { type MatchRange, matchRanges, matchSegments } from "@ui-sdk/core/text-match";
import {
  Command,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react/command";
import { Search } from "lucide-react";
import type { ReactNode } from "react";

export function SearchList({
  label,
  query,
  onQueryChange,
  describeResults,
  children,
}: {
  label: string;
  query: string;
  onQueryChange: (query: string) => void;
  /** Read out by screen readers when typing pauses. */
  describeResults: () => string;
  children: ReactNode;
}) {
  return (
    <Command
      filter={false}
      autoHighlight={query.trim() !== ""}
      query={query}
      onQueryChange={(next) => onQueryChange(next)}
      announcement={describeResults}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="relative mx-card mb-2">
        <Search
          aria-hidden="true"
          size={20}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-accent"
        />
        <CommandInput
          aria-label={label}
          placeholder={label}
          enterKeyHint="done"
          maxLength={60}
          className="min-h-12 w-full rounded-full border border-field bg-surface pr-3 pl-11 placeholder:text-muted placeholder:opacity-100"
        />
      </div>
      <CommandList className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-card pb-[max(20px,env(safe-area-inset-bottom))]">
        {children}
      </CommandList>
    </Command>
  );
}

export function SearchGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <CommandGroup className="pt-3">
      <CommandGroupLabel className="pb-1 font-bold text-accent text-sm">{title}</CommandGroupLabel>
      <div role="presentation" className="divide-y divide-line">
        {children}
      </div>
    </CommandGroup>
  );
}

export function SearchOption({
  id,
  name,
  onChoose,
  children,
}: {
  id: string;
  name: string;
  onChoose: () => void;
  children: ReactNode;
}) {
  return (
    <div role="presentation">
      <CommandItem
        value={id}
        label={name}
        onSelect={() => onChoose()}
        className="card-row flex min-h-[44px] cursor-pointer items-center gap-4 rounded-xl py-2 text-left data-highlighted:bg-paper data-highlighted:outline-2 data-highlighted:outline-focus data-highlighted:-outline-offset-2"
      >
        {children}
      </CommandItem>
    </div>
  );
}

function joinOverlaps(ranges: MatchRange[]) {
  const joined: MatchRange[] = [];
  for (const range of ranges.toSorted((a, b) => a.start - b.start)) {
    const last = joined.at(-1);
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else joined.push({ ...range });
  }
  return joined;
}

export function MatchedText({ text, query }: { text: string; query: string }) {
  const words = query.split(/\s+/).filter(Boolean);
  const ranges = joinOverlaps(words.flatMap((word) => matchRanges(text, word, "contains")));
  let start = 0;
  return matchSegments(text, ranges).map((segment) => {
    const key = start;
    start += segment.text.length;
    return segment.match ? (
      <mark key={key} className="bg-transparent text-accent underline underline-offset-4">
        {segment.text}
      </mark>
    ) : (
      segment.text
    );
  });
}
