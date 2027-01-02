import { formatDay } from "@planner/planning-engine";
import { Check, Trash2, WandSparkles } from "lucide-react";
import type { ReactNode } from "react";
import { useTrips } from "@/features/trips/state/trip-context.tsx";
import { Button } from "@/shared/components/ui/button.tsx";
import { ToggleChoice } from "@/shared/components/ui/toggle.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { tripForWishes, useWishList } from "../hooks/use-wish-list.ts";
import { daysLeft } from "../utils/wish-list.ts";
import { type Asked, useAddToDay, useAsksDay, useWishing } from "./day-adding.tsx";

const ANY_DAY = "any";

/** Just been on it, or hoping to. Before a trip starts hoping comes first. */
export function RideChoice({ thing, when, onAdded }: Asked) {
  const isBeforeTrip = useAsksDay();
  const addToDay = useAddToDay();
  const beenOnIt = (
    <div className="grid">
      <Button
        variant={isBeforeTrip ? "secondary" : "primary"}
        onClick={() => {
          onAdded();
          addToDay(thing, when);
        }}
      >
        <Check aria-hidden="true" size={20} /> Just been on it
      </Button>
    </div>
  );
  const hoping = <Hoping thing={thing} onAdded={onAdded} />;
  return (
    <div className="space-y-4">
      {isBeforeTrip ? hoping : beenOnIt}
      <div className="border-line border-t pt-4">{isBeforeTrip ? beenOnIt : hoping}</div>
    </div>
  );
}

function Hoping({ thing: { placeId, name }, onAdded }: Pick<Asked, "thing" | "onAdded">) {
  const today = useToday();
  const { state } = useTrips();
  const trip = tripForWishes(state, today);
  const hope = useWishList(trip).find(({ wish }) => wish.rideId === placeId);
  const { wishFor, dropWish } = useWishing();
  if (!placeId) return null;
  const days = trip ? daysLeft(trip.trip.plan, today) : [today];
  const onlyDay = days.length === 1 ? days[0] : undefined;
  const options = [
    ...(onlyDay ? [] : [{ id: ANY_DAY, name: "Any day" }]),
    ...days.map((day) => ({ id: day, name: day === today ? "Today" : formatDay(day) })),
  ];
  const chosen = hope ? (hope.day ?? onlyDay ?? ANY_DAY) : "";
  return (
    <div className="space-y-3">
      <Heading>{hope ? "On your wish list" : "Want to ride it?"}</Heading>
      <ToggleChoice
        label="Day to ride it"
        options={options}
        value={chosen}
        onChange={(id) => {
          onAdded();
          wishFor(placeId, name, id === ANY_DAY ? null : id, trip);
        }}
      />
      {days.length > 1 && (
        <p className="text-muted text-sm">
          If you don’t get to it, it stays on your list for the next day.
        </p>
      )}
      {hope && (
        <Button
          onClick={() => {
            onAdded();
            dropWish(hope.wish);
          }}
        >
          <Trash2 aria-hidden="true" size={18} /> Take off the list
        </Button>
      )}
    </div>
  );
}

const Heading = ({ children }: { children: ReactNode }) => (
  <h3 className="flex items-center gap-2 font-semibold">
    <WandSparkles aria-hidden="true" size={18} className="shrink-0 text-accent" />
    {children}
  </h3>
);
