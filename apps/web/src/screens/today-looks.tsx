import { ChevronRight, Flag, ListTree, Utensils } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "react-router";
import { jumpToSection, useSectionInView } from "../state/section-in-view.ts";
import { useTabBarShrunk } from "../state/tab-bar.ts";
import { useTrip } from "../state/trip-context.tsx";
import { JumpSheet, ToggleChoice, ViewTabs } from "../ui/controls.tsx";
import { Stack } from "../ui/layout.tsx";
import { Bookings, ParkTimes, ShowTimes, useDay } from "./day-cards.tsx";
import { HOTELS, landAnchor, Restaurants, useRestaurantsOn } from "./restaurants-card.tsx";
import { useTodaySummary } from "./today-summary.ts";

const looks = [
  { id: "1", name: "1 Jump bar" },
  { id: "2", name: "2 Tabs" },
  { id: "3", name: "3 By the footer" },
  { id: "4", name: "4 Shorter lists" },
  { id: "5", name: "5 Jump to list" },
  { id: "3-and-4", name: "3 and 4 together" },
] as const;
type Look = (typeof looks)[number]["id"];

const FIRST_SHOWS = 4;
const sections = ["shows", "restaurants"] as const;
type SectionId = (typeof sections)[number];
const sectionIds: string[] = [...sections];
const sectionLooks = {
  shows: { name: "Shows", icon: Flag },
  restaurants: { name: "Restaurants", icon: Utensils },
};

export function TodayOnPhone() {
  const [params, setParams] = useSearchParams();
  const look = looks.find(({ id }) => id === params.get("look"))?.id ?? "1";
  return (
    <Stack>
      <div className="rounded-3xl border-2 border-accent border-dashed p-[14px]">
        <ToggleChoice
          label="Try a way to get around"
          showLabel
          options={looks}
          value={look}
          onChange={(id) => setParams({ look: id }, { replace: true, preventScrollReset: true })}
        />
      </div>
      <LookContent key={look} look={look} />
    </Stack>
  );
}

function LookContent({ look }: { look: Look }) {
  switch (look) {
    case "1":
      return (
        <>
          <JumpBar />
          <TopCards />
          <Lists underBar />
        </>
      );
    case "2":
      return (
        <>
          <TopCards />
          <ListTabs />
        </>
      );
    case "3":
      return (
        <>
          <TopCards />
          <Lists />
          <BesideFooter />
        </>
      );
    case "4":
      return (
        <>
          <TopCards />
          <Lists short />
        </>
      );
    case "5":
      return (
        <>
          <TopCards />
          <ListsWithSheet />
        </>
      );
    case "3-and-4":
      return (
        <>
          <TopCards />
          <Lists short />
          <BesideFooter />
        </>
      );
  }
}

function TopCards() {
  const { trip } = useTrip();
  return (
    <>
      <ParkTimes />
      {trip.stage === "own" && <Bookings />}
    </>
  );
}

function Anchor({
  id,
  underBar,
  children,
}: {
  id: string;
  underBar: boolean;
  children: ReactNode;
}) {
  return (
    <div id={id} className={underBar ? "scroll-mt-[195px]" : "scroll-mt-[133px]"}>
      {children}
    </div>
  );
}

function Lists({ short = false, underBar = false }: { short?: boolean; underBar?: boolean }) {
  return (
    <>
      <Anchor id="shows" underBar={underBar}>
        <ShowTimes first={short ? FIRST_SHOWS : undefined} />
      </Anchor>
      <Anchor id="restaurants" underBar={underBar}>
        <Restaurants folded={short} />
      </Anchor>
    </>
  );
}

function SectionLabel({ id, summary }: { id: SectionId; summary?: string }) {
  const { name, icon: Icon } = sectionLooks[id];
  return (
    <>
      <Icon aria-hidden="true" size={20} className="shrink-0" />
      <span>
        {name}
        {summary && <span className="block font-normal text-xs"> {summary}</span>}
      </span>
    </>
  );
}

function JumpLinks({ summary }: { summary?: Record<SectionId, string> }) {
  const current = useSectionInView(sectionIds);
  return (
    <nav aria-label="On this page" className="jump-switch">
      {sections.map((id) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={current === id ? "location" : undefined}
          onClick={(event) => {
            event.preventDefault();
            jumpToSection(id);
          }}
          className="jump-choice"
        >
          <SectionLabel id={id} {...(summary && { summary: summary[id] })} />
        </a>
      ))}
    </nav>
  );
}

function JumpBar() {
  return (
    <div className="jump-bar">
      <JumpLinks summary={useTodaySummary()} />
    </div>
  );
}

function BesideFooter() {
  return (
    <div data-shrunk={useTabBarShrunk()} className="beside-footer">
      <JumpLinks />
    </div>
  );
}

const tabContent = { shows: <ShowTimes />, restaurants: <Restaurants /> };

function ListTabs() {
  const summary = useTodaySummary();
  const [view, setView] = useState<SectionId>("shows");
  const lists = useRef<HTMLDivElement>(null);
  const change = (next: SectionId) => {
    setView(next);
    const past = 117 - (lists.current?.getBoundingClientRect().top ?? 117);
    if (past > 0) window.scrollBy({ top: -past, behavior: "instant" });
  };
  return (
    <div ref={lists} className="min-h-dvh">
      <ViewTabs
        label="Today's lists"
        value={view}
        onChange={change}
        views={sections.map((id) => ({
          id,
          tab: <SectionLabel id={id} summary={summary[id]} />,
          content: tabContent[id],
        }))}
      />
    </div>
  );
}

function ListsWithSheet() {
  const { today } = useDay();
  const { lands } = useRestaurantsOn(today);
  const summary = useTodaySummary();
  const names = [...(lands ?? []).map(({ name }) => name), "Disney Village"];
  const [open, setOpen] = useState<string[]>(["Main Street, U.S.A."]);
  const openIn = (land: string) => {
    const known = lands?.find(({ name }) => name === land);
    if (!known) return "No hours listed";
    const count = known.types
      .flatMap(({ restaurants }) => restaurants)
      .filter(({ state }) => state.kind === "open").length;
    return `${count || "None"} open now`;
  };
  const jump = (id: string) => {
    const land = names.find((name) => landAnchor(name) === id);
    if (land) flushSync(() => setOpen([...new Set([...open, land])]));
    jumpToSection(id);
  };
  const small = (name: string, detail: string) => (
    <span>
      {name}
      <span className="block font-normal text-muted text-sm"> {detail}</span>
    </span>
  );
  return (
    <>
      <Anchor id="shows" underBar={false}>
        <ShowTimes />
      </Anchor>
      <Anchor id="restaurants" underBar={false}>
        <Restaurants openLands={{ open, onChange: setOpen }} />
      </Anchor>
      <div data-tab-bar={useTabBarShrunk() ? "shrunk" : "open"}>
        <JumpSheet
          title="Jump to"
          trigger={
            <>
              <ListTree aria-hidden="true" size={20} />
              Jump to
            </>
          }
          onJump={jump}
          groups={[
            {
              id: "lists",
              large: true,
              places: sections.map((id) => ({
                id,
                content: (
                  <>
                    <span className="flex flex-1 items-center gap-3">
                      <SectionLabel id={id} summary={summary[id]} />
                    </span>
                    <ChevronRight aria-hidden="true" size={20} />
                  </>
                ),
              })),
            },
            {
              id: "lands",
              large: false,
              places: [
                ...names.map((name) => ({
                  id: landAnchor(name),
                  content: small(name, openIn(name)),
                })),
                { id: HOTELS, content: small("Disney hotels", "7 hotels") },
              ],
            },
          ]}
        />
      </div>
    </>
  );
}
