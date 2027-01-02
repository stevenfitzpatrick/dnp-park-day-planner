import { formatWeekday } from "@planner/planning-engine";
import { Check, MoonStar } from "lucide-react";
import { type ReactNode, useState } from "react";
import { areaName, parkIdOfArea } from "@/features/recommendations/utils/whats-next.ts";
import { RidePicture } from "@/features/rides/components/ride-art.tsx";
import { Wait } from "@/features/rides/components/wait.tsx";
import { useLiveQueues } from "@/features/rides/hooks/use-live-queues.ts";
import { ridePlaces } from "@/services/themeparks/catalog/ride-places.ts";
import { type Queue, shortestFirst } from "@/services/themeparks/queues.ts";
import { IconButton, RowButton } from "@/shared/components/ui/button.tsx";
import { Badge } from "@/shared/components/ui/layout.tsx";
import type { Addable } from "../state/my-day.ts";
import type { Hope } from "../utils/wish-list.ts";
import { RidePanel, useAddToDay } from "./day-adding.tsx";

const toRide = ({ wish: { rideId, name } }: Hope): Addable => ({
  kind: "ride",
  placeId: rideId,
  name,
});

/** Today's hopes with their live queues, the shortest first. */
export function HopingToRideToday({ hopes, onTicked }: { hopes: Hope[]; onTicked: () => void }) {
  const { queues } = useLiveQueues();
  const addToDay = useAddToDay();
  const reported = new Map(
    queues.status === "known" ? queues.rides.map((ride) => [ride.id, ride]) : [],
  );
  const rows = hopes
    .map((hope) => ({ hope, ride: reported.get(hope.wish.rideId) }))
    .toSorted((a, b) => byQueue(a.ride, b.ride));
  return (
    <HopeList level="h3" note="Any time today">
      {rows.map(({ hope, ride }) => (
        <HopeRow key={hope.wish.rideId} hope={hope} aside={ride && <QueueNow ride={ride} />}>
          <IconButton
            variant="onCard"
            label={`Been on ${hope.wish.name}`}
            onPress={() => {
              onTicked();
              addToDay(toRide(hope), "now");
            }}
          >
            <span className="grid size-[32px] place-items-center rounded-full border-2 border-field text-muted">
              <Check aria-hidden="true" size={18} strokeWidth={2.6} />
            </span>
          </IconButton>
        </HopeRow>
      ))}
    </HopeList>
  );
}

export function HopingToRide({ hopes }: { hopes: Hope[] }) {
  return (
    <HopeList level="h4" note={`${hopes.length} ${hopes.length === 1 ? "ride" : "rides"}`}>
      {hopes.map((hope) => (
        <HopeRow key={hope.wish.rideId} hope={hope} />
      ))}
    </HopeList>
  );
}

const isOpen = (ride: Queue | undefined) => ride?.status === "open";

const byQueue = (a: Queue | undefined, b: Queue | undefined) =>
  Number(isOpen(b)) - Number(isOpen(a)) || (a && b && isOpen(a) ? shortestFirst(a, b) : 0);

const statusWords = {
  closed: "Closed",
  down: "Down for now",
  refurbishment: "Being refurbished",
  unknown: "Queue unknown",
};

const QueueNow = ({ ride: { status, waitMinutes } }: { ride: Queue }) =>
  status === "open" ? (
    <Wait minutes={waitMinutes} />
  ) : (
    <Badge tone="neutral">{statusWords[status]}</Badge>
  );

function HopeList({
  level: Heading,
  note,
  children,
}: {
  level: "h3" | "h4";
  note: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Heading className="font-bold text-title">Hoping to ride</Heading>
        <p className="text-muted text-sm">{note}</p>
      </div>
      <ul>{children}</ul>
    </div>
  );
}

function HopeRow({
  hope,
  aside,
  children,
}: {
  hope: Hope;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const [isChanging, setChanging] = useState(false);
  const { wish, missedOn } = hope;
  const areaId = ridePlaces.get(wish.rideId)?.areaId ?? "";
  const park = areaName(parkIdOfArea(areaId) ?? null);
  return (
    <li className="flex items-center gap-1 border-line border-t first:border-t-0">
      <RowButton
        onPress={() => setChanging(true)}
        className="flex min-w-0 flex-1 items-center gap-4 py-2.5"
      >
        <span className="shrink-0">
          <RidePicture id={wish.rideId} />
        </span>
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 flex-1 basis-[7rem]">
            <span className="wrap-anywhere block font-semibold leading-snug">{wish.name}</span>{" "}
            {missedOn ? (
              <span className="flex items-center gap-1 font-semibold text-sm text-warn">
                <MoonStar aria-hidden="true" size={14} className="shrink-0" />
                From {formatWeekday(missedOn)}
              </span>
            ) : (
              <span className="block text-muted text-sm">{park}</span>
            )}
          </span>
          {aside}
        </span>
        <span className="sr-only">Change</span>
      </RowButton>
      {children}
      <RidePanel thing={toRide(hope)} open={isChanging} onOpenChange={setChanging} />
    </li>
  );
}
