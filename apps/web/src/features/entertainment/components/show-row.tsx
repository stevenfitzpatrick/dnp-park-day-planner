import { formatParisTime, PARKS } from "@planner/planning-engine";
import type { ReactNode } from "react";
import { InYourDay } from "@/features/day-plan/components/day-adding.tsx";
import { parks } from "@/features/resort/components/day-cards.tsx";
import { parkTickets } from "@/features/resort/components/park-tickets.ts";
import type { DayShow } from "@/services/themeparks/day-times.ts";
import type { PerformanceKind } from "@/services/themeparks/performances.ts";
import { formatDuration } from "@/shared/utils/format.ts";
import { showFacts } from "../data/show-facts.ts";
import { officialShowPage } from "../data/show-pages.ts";
import { shortName } from "../utils/short-name.ts";
import { LaterTimes } from "./show-time-labels.tsx";

export function ShowRow({
  show,
  onceWords,
  countdown,
}: {
  show: DayShow;
  onceWords: string;
  countdown: ReactNode;
}) {
  const about = showFacts(show.code)?.about;
  return (
    <li className="grid grid-cols-[4.25rem_1fr] grid-rows-[auto_1fr] items-start gap-x-2 gap-y-1.5 border-line border-t py-3 first:border-t-0 @min-[38rem]:grid-cols-[5.5rem_1.2fr_1fr] @min-[38rem]:grid-rows-none @min-[38rem]:items-center @min-[38rem]:gap-x-3">
      <div className="row-span-2 tabular-nums @min-[38rem]:row-span-1">
        <p className="font-bold text-xl leading-tight">{formatParisTime(show.next)}</p>
        {countdown}
        <div className="-ml-2.5">
          <InYourDay
            thing={{ kind: "show", placeId: show.code, name: shortName(show.name) }}
            when={{ startsAt: show.next }}
            corner
          />
        </div>
      </div>
      <div className="min-w-0 space-y-0.5">
        <Name show={show} />
        {about && <p className="text-sm">{about}</p>}
        <Place show={show} />
      </div>
      <div className="@max-[38rem]:col-start-2">
        <LaterTimes show={show} onceWords={onceWords} />
      </div>
    </li>
  );
}

const kindNames: Record<PerformanceKind, string | null> = {
  show: null,
  parade: "Parade",
  fireworks: "Fireworks",
};

function Name({ show }: { show: DayShow }) {
  const page = officialShowPage(show.code);
  const kind = kindNames[show.kind];
  const name = shortName(show.name);
  return (
    <p className="font-bold text-[1.0625rem] leading-snug">
      {page ? (
        <a
          href={page}
          className="-my-2.5 inline-block min-h-[44px] py-2.5 underline decoration-1 decoration-current/40 underline-offset-4 hover:decoration-current"
        >
          {name}
          <span className="sr-only"> on the official site</span>
        </a>
      ) : (
        name
      )}
      {kind && (
        <>
          {" "}
          <span className="inline-block rounded-md bg-sun px-1.5 align-[1px] text-on-sun text-xs leading-5">
            {kind}
          </span>
        </>
      )}
    </p>
  );
}

const parkColours: ReadonlyMap<string, string> = new Map([
  [PARKS.disneyland.id, "text-title"],
  [PARKS.adventureWorld.id, "text-accent"],
]);

function Place({ show }: { show: DayShow }) {
  const id = parks.find(({ name }) => name === show.park)?.id ?? "";
  const ticket = parkTickets.get(id);
  const venue = showFacts(show.code)?.venue;
  return (
    <p className="text-muted text-sm">
      <span className={`whitespace-nowrap font-bold ${parkColours.get(id) ?? ""}`}>
        {ticket && (
          <ticket.icon
            aria-hidden="true"
            className="mr-0.5 inline-block size-[16px] align-[-3px]"
          />
        )}
        {ticket?.name ?? "Park unknown"}
      </span>
      {venue && ` · ${venue}`}
      {show.durationMinutes !== null && (
        <>
          {" · "}
          <span className="whitespace-nowrap">lasts {formatDuration(show.durationMinutes)}</span>
        </>
      )}
    </p>
  );
}
