import { formatDay, formatParisTime, formatWeekday } from "@planner/planning-engine";
import {
  CalendarDays,
  Check,
  ChevronRight,
  type LucideIcon,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { useState } from "react";
import { useTrips } from "@/features/trips/state/trip-context.tsx";
import { RowButton } from "@/shared/components/ui/button.tsx";
import { ToggleChoice } from "@/shared/components/ui/toggle.tsx";
import { useCurrentTime, useToday } from "@/shared/hooks/clock.ts";
import { focusOnMount } from "@/shared/utils/focus.ts";
import { tripForWishes, useWishList } from "../hooks/use-wish-list.ts";
import { daysLeft, type Hope } from "../utils/wish-list.ts";
import { type Asked, useAddToDay, useWishing } from "./day-adding.tsx";

const ANY_DAY = "any";
const WHAT_A_WISH_DOES = "We’ll suggest it when the queue is good";

/** Hoping to ride it, or just been on it. Each row says what a tap will do. */
export function RideChoice({ thing, when, onAdded }: Asked) {
  const { placeId, name } = thing;
  const [isChoosingDay, setChoosingDay] = useState(false);
  const now = useCurrentTime();
  const today = useToday();
  const { state } = useTrips();
  const trip = tripForWishes(state, today);
  const hope = useWishList(trip).find(({ wish }) => wish.rideId === placeId);
  const addToDay = useAddToDay();
  const { wishFor, dropWish } = useWishing();
  const days = trip ? daysLeft(trip.trip.plan, today) : [today];

  const choose = (act: () => void) => () => {
    onAdded();
    act();
  };
  const wish = (day: string | null) => {
    if (placeId) wishFor(placeId, name, day, trip);
  };
  if (isChoosingDay)
    return (
      <DayToRide
        days={hope ? days : days.filter((day) => day !== today)}
        today={today}
        hope={hope}
        onChoose={(day) => choose(() => wish(day))()}
      />
    );

  const first = firstWish(days, today);
  const beenOnIt = (
    <ChoiceRow
      icon={Check}
      title="Just been on it"
      note={`Goes in your day as done at ${formatParisTime(now)}`}
      onPress={choose(() => addToDay(thing, when))}
    />
  );
  return (
    <ul className="divide-y divide-line">
      {placeId && !hope && (
        <ChoiceRow
          icon={WandSparkles}
          title={first.title}
          note={first.note}
          onPress={choose(() => wish(first.day))}
        />
      )}
      {hope && beenOnIt}
      {placeId && days.length > 1 && (
        <ChoiceRow
          icon={CalendarDays}
          title={hope ? "Change the day" : first.otherDays}
          note={
            hope
              ? `It’s on your wish list for ${dayWords(hope.day, today)}`
              : "Pick a day, or any day"
          }
          opensMore
          onPress={() => setChoosingDay(true)}
        />
      )}
      {hope ? (
        <ChoiceRow
          icon={Trash2}
          title="Take off your wish list"
          note="We’ll stop putting it first"
          onPress={choose(() => dropWish(hope.wish))}
        />
      ) : (
        beenOnIt
      )}
    </ul>
  );
}

const dayWords = (day: string | null, today: string) =>
  day === null ? "any day" : day === today ? "today" : formatDay(day);

/** What one tap does: today while the trip is on, otherwise its only day, or any of them. */
function firstWish(days: string[], today: string) {
  const [first] = days;
  if (first === today)
    return {
      day: today,
      title: "Add to today’s wish list",
      note: WHAT_A_WISH_DOES,
      otherDays: "Add for another day",
    };
  const day = days.length === 1 && first ? first : null;
  return {
    day,
    title: day ? `Add to ${formatWeekday(day)}’s wish list` : "Add to your trip’s wish list",
    note: day ? WHAT_A_WISH_DOES : "For any day, when the queue is good",
    otherDays: "Add for one day",
  };
}

function ChoiceRow({
  icon: Icon,
  title,
  note,
  opensMore = false,
  onPress,
}: {
  icon: LucideIcon;
  title: string;
  note: string;
  opensMore?: boolean;
  onPress: () => void;
}) {
  return (
    <li className="py-1">
      <RowButton onPress={onPress} className="flex items-center gap-4 py-2">
        <span className="grid size-[44px] shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
          <Icon aria-hidden="true" size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{title}</span>{" "}
          <span className="block text-muted text-sm">{note}</span>
        </span>
        {opensMore && (
          <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-accent" />
        )}
      </RowButton>
    </li>
  );
}

function DayToRide({
  days,
  today,
  hope,
  onChoose,
}: {
  days: string[];
  today: string;
  hope: Hope | undefined;
  onChoose: (day: string | null) => void;
}) {
  return (
    <div className="space-y-3">
      <h3 ref={focusOnMount} tabIndex={-1} className="font-semibold">
        Which day’s wish list?
      </h3>
      <ToggleChoice
        label="Day to ride it"
        options={[
          ...days.map((day) => ({ id: day, name: day === today ? "Today" : formatDay(day) })),
          { id: ANY_DAY, name: "Any day" },
        ]}
        value={hope ? (hope.day ?? ANY_DAY) : ""}
        onChange={(id) => onChoose(id === ANY_DAY ? null : id)}
      />
      <p className="text-muted text-sm">
        If you don’t get to it, it stays on your list for the next day.
      </p>
    </div>
  );
}
