import { formatParisTime } from "@planner/planning-engine";
import {
  Baby,
  Clock,
  FastForward,
  type LucideIcon,
  RollerCoaster,
  Ruler,
  User,
  Users,
} from "lucide-react";
import { type ReactNode, useCallback, useState, useSyncExternalStore } from "react";
import {
  type RideFacts,
  rideFacts,
  UNCHECKED_RIDE,
} from "@/services/themeparks/catalog/ride-facts.ts";
import type { Queue } from "@/services/themeparks/queues.ts";
import {
  CHECKING_CLOSING_TIME,
  describeClosing,
  rideHours,
} from "@/services/themeparks/ride-hours.ts";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { euros } from "@/shared/utils/format.ts";
import { useNight } from "../hooks/use-live-queues.ts";
import { hasParentSwap, hasPremierAccess, hasSingleRider } from "../utils/ride-filters.ts";

const kindLabels = { family: "Family friendly", thrill: "Thrill ride" };

export const ROOM_FOR_CLOSING_TIME = "min-w-[min(13rem,100%)] @min-[18rem]:whitespace-nowrap";

export function RideDetails({
  ride,
  singleRiderBesideWait = false,
}: {
  ride: Queue;
  singleRiderBesideWait?: boolean;
}) {
  const facts = rideFacts.get(ride.id) ?? UNCHECKED_RIDE;
  const { night, isCheckingHours } = useNight();
  const [nearScreen, setNearScreen] = useState(
    () => rideHours(ride.id).current().status !== "checking",
  );
  const watchPosition = useCallback((element: Element | null) => {
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        setNearScreen(true);
        observer.disconnect();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={watchPosition}
      className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted text-sm"
    >
      {hasSingleRider(ride) && !singleRiderBesideWait && (
        <Detail icon={User} highlighted>
          {describeSingleRider(ride)}
        </Detail>
      )}
      {hasPremierAccess(ride) && (
        <Detail icon={FastForward} highlighted={!isPremierAccessSoldOut(ride)}>
          {describePremierAccess(ride)}
        </Detail>
      )}
      <Detail icon={Ruler}>{describeHeight(facts)}</Detail>
      {facts.kind !== "unknown" && (
        <Detail icon={facts.kind === "thrill" ? RollerCoaster : Users}>
          {kindLabels[facts.kind]}
        </Detail>
      )}
      {hasParentSwap(ride) && <Detail icon={Baby}>Parent swap</Detail>}
      {!night && (
        <div className={ROOM_FOR_CLOSING_TIME}>
          <Detail icon={Clock}>
            {nearScreen && !isCheckingHours ? <ClosingTime ride={ride} /> : CHECKING_CLOSING_TIME}
          </Detail>
        </div>
      )}
    </div>
  );
}

const isPremierAccessSoldOut = ({ status, premierAccess }: Queue) =>
  status === "open" && premierAccess !== null && premierAccess.sale !== "available";

function describePremierAccess(ride: Queue) {
  const { priceEuros = null, nextSlot = null } = ride.premierAccess ?? {};
  const label = priceEuros === null ? "Premier Access" : `Premier Access ${euros(priceEuros)}`;
  if (isPremierAccessSoldOut(ride)) return `${label}, none on sale now`;
  return ride.status === "open" && nextSlot
    ? `${label}, ${formatParisTime(nextSlot.startsAt)}–${formatParisTime(nextSlot.endsAt)}`
    : label;
}

function describeSingleRider({ status, singleRider }: Queue) {
  if (status !== "open") return "Single rider";
  const minutes = singleRider?.waitMinutes ?? null;
  if (minutes === null) return "Single rider, wait unknown";
  return minutes === 0 ? "Single rider, no queue" : `Single rider ${minutes} min`;
}

function ClosingTime({ ride }: { ride: Queue }) {
  const hours = rideHours(ride.id);
  const live = useSyncExternalStore(hours.subscribe, hours.current);
  return describeClosing(live, ride.status, useCurrentTime());
}

export function describeHeight({ minHeightCm, minHeightToDriveAloneCm }: RideFacts) {
  if (minHeightCm === "unknown") return "Height limit unknown";
  if (minHeightCm === null) return "No height limit";
  return minHeightToDriveAloneCm
    ? `${minHeightCm} cm or taller, ${minHeightToDriveAloneCm} cm to drive alone`
    : `${minHeightCm} cm or taller`;
}

function Detail({
  icon: Icon,
  highlighted = false,
  children,
}: {
  icon: LucideIcon;
  highlighted?: boolean;
  children: ReactNode;
}) {
  return (
    <p
      className={`flex items-center gap-1.5 tabular-nums ${highlighted ? "font-semibold text-accent" : ""}`}
    >
      <Icon aria-hidden="true" size={16} className="shrink-0" />
      {children}
    </p>
  );
}
