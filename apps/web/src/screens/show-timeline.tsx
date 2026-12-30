import { formatParisTime } from "@planner/planning-engine";
import { Flag } from "lucide-react";
import { showsOnDay, showTimeline, type TimelineShow } from "../state/day-times.ts";
import { formatDuration } from "../ui/format.ts";
import { Section } from "../ui/layout.tsx";
import { ShowName } from "../ui/show-name.tsx";
import {
  CheckingShows,
  FinishedShows,
  NO_SHOW_TIMES,
  ShowList,
  ShowPlace,
  useDay,
  useTodaysShows,
} from "./day-cards.tsx";

export function ShowTimelineCard() {
  const { label } = useDay();
  return (
    <Section title="Show times" icon={Flag} action={label}>
      <Shows />
    </Section>
  );
}

function Shows() {
  const { status, ...shows } = useTodaysShows();
  if (status === "checking") return <CheckingShows />;
  const { upcoming, finished } = showsOnDay(shows.performances, shows.day, shows.now);
  const timeline = showTimeline(upcoming, shows.now);
  const list = <ShowList {...shows} none={NO_SHOW_TIMES} />;
  if (!timeline) return list;
  return (
    <div className="@container">
      <div className="@min-[62rem]:hidden">{list}</div>
      <div className="@max-[62rem]:hidden">
        <div className="relative">
          <div aria-hidden="true" className="ml-[20rem] h-7 text-muted text-sm tabular-nums">
            <div className="relative mx-8">
              {timeline.hours.map(({ instant, at }) => (
                <span
                  key={instant}
                  className="absolute -translate-x-1/2"
                  style={{ left: `${at}%` }}
                >
                  {formatParisTime(instant)}
                </span>
              ))}
            </div>
          </div>
          <div aria-hidden="true" className="absolute inset-y-7 right-8 bottom-0 left-[22rem]">
            <div
              className="absolute inset-y-0 w-0.5 bg-title opacity-60"
              style={{ left: `${timeline.nowAt}%` }}
            />
          </div>
          <ul>
            {timeline.shows.map((entry) => (
              <TimelineRow key={`${entry.show.code} ${entry.show.name}`} entry={entry} />
            ))}
          </ul>
        </div>
        <p className="border-line border-t py-2.5 text-muted text-sm">
          The line is the time now, {formatParisTime(shows.now)}.
        </p>
        <FinishedShows count={finished} />
      </div>
    </div>
  );
}

function TimelineRow({ entry: { show, marks, gap } }: { entry: TimelineShow }) {
  const [first] = marks;
  const last = marks.at(-1);
  const rows = Math.max(...marks.map(({ row }) => row)) + 1;
  return (
    <li className="grid grid-cols-[20rem_minmax(0,1fr)] items-center border-line border-t py-2">
      <div className="pr-4">
        <ShowName code={show.code} name={show.name} />
        <ShowPlace show={show} />
        {gap && <p className="text-muted text-sm">Every {formatDuration(gap)}</p>}
      </div>
      <div className="relative mx-8" style={{ height: `${rows * 2}rem` }}>
        {gap && first && last && (
          <div
            aria-hidden="true"
            className="absolute top-3.5 h-0.5 bg-field"
            style={{ left: `${first.at}%`, width: `${last.at - first.at}%` }}
          />
        )}
        <ul>
          {marks.map(({ instant, at, row }) => (
            <li
              key={instant}
              className={`absolute -translate-x-1/2 rounded-full px-2 py-0.5 font-bold text-on-accent text-sm tabular-nums ${show.kind === "fireworks" ? "bg-title" : "bg-accent"}`}
              style={{ left: `${at}%`, top: `${row * 2 + 0.125}rem` }}
            >
              {formatParisTime(instant)}
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
