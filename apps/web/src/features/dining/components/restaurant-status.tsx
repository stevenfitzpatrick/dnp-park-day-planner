import { formatParisTime } from "@planner/planning-engine";
import {
  CalendarCheck,
  Check,
  CircleQuestionMark,
  Clock,
  Hourglass,
  type LucideIcon,
  X,
} from "lucide-react";
import type { RestaurantState } from "@/services/themeparks/restaurants.ts";

export type Look = "open" | "planned" | "soon" | "later" | "closed" | "unknown";
export type Status = { look: Look; words: string };

export const looks: Record<Look, { icon: LucideIcon; colour: string }> = {
  open: { icon: Check, colour: "text-good" },
  planned: { icon: CalendarCheck, colour: "text-good" },
  soon: { icon: Hourglass, colour: "text-warn" },
  later: { icon: Clock, colour: "text-muted" },
  closed: { icon: X, colour: "text-bad" },
  unknown: { icon: CircleQuestionMark, colour: "text-muted" },
};

export const noHoursListed: Status = { look: "unknown", words: "No hours listed" };

export function statusOf(state: RestaurantState): Status {
  switch (state.kind) {
    case "open":
      return { look: "open", words: `Open until ${formatParisTime(state.closesAt)}` };
    case "planned":
      return {
        look: "planned",
        words: `Open ${formatParisTime(state.opensAt)} to ${formatParisTime(state.closesAt)}`,
      };
    case "soon":
      return { look: "soon", words: `Opens soon, ${formatParisTime(state.opensAt)}` };
    case "later":
      return { look: "later", words: `Opens ${formatParisTime(state.opensAt)}` };
    case "finished":
      return { look: "closed", words: `Closed at ${formatParisTime(state.closesAt)}` };
    case "not-open-now":
      return { look: "closed", words: "Not open right now" };
    case "closed":
      return { look: "closed", words: "Closed all day" };
    case "refurbishment":
      return { look: "closed", words: "Being refurbished" };
  }
}

export function StatusLine({ status: { look, words } }: { status: Status }) {
  const { icon: Icon, colour } = looks[look];
  return (
    <span className={`status flex items-center gap-1.5 font-bold text-sm ${colour}`}>
      {look === "unknown" ? (
        <Icon aria-hidden="true" size={18} strokeWidth={2.5} className="shrink-0" />
      ) : (
        <span className="grid size-[18px] shrink-0 place-items-center rounded-full bg-current">
          <Icon aria-hidden="true" size={12} strokeWidth={3.5} className="text-surface" />
        </span>
      )}
      {words}
    </span>
  );
}
