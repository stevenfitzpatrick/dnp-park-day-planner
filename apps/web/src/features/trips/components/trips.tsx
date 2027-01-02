import { formatDay, formatParisTime, parisDate } from "@planner/planning-engine";
import { CalendarDays, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { Badge, Section } from "@/shared/components/ui/layout.tsx";
import { useToday } from "@/shared/hooks/clock.ts";
import { useBookingDraft } from "../state/booking-draft.tsx";
import { useTrip, useTrips } from "../state/trip-context.tsx";
import { subjectOf } from "../state/trip-library.ts";
import {
  everyTrip,
  hasUnsent,
  isAddingTrip,
  type ListedTrip,
  openSaved,
  openTripId,
} from "../state/trip-store.ts";
import type { Clash } from "../utils/combine.ts";
import { type Booking, bookingPartySize, isDayTrip, type Plan } from "../utils/trip.ts";

const shortDay = (day: string) => formatDay(day).replace(/^\w+ /, "");

export function tripName({ dates }: Pick<Plan, "dates">): string {
  if (!dates) return "Trip without dates";
  const [first, last] = [shortDay(dates.first), shortDay(dates.last)];
  if (first === last) return first;
  const [day, month] = first.split(" ");
  return last.endsWith(` ${month}`) ? `${day} to ${last}` : `${first} to ${last}`;
}

function useTripChoice() {
  const { store } = useTrips();
  const navigate = useNavigate();
  const [, setBookingDraft] = useBookingDraft();
  return (id: string) => {
    setBookingDraft(null);
    store.open(id);
    navigate("/trip", { viewTransition: true });
  };
}

function useAddAnother() {
  const { store } = useTrips();
  const navigate = useNavigate();
  const [, setBookingDraft] = useBookingDraft();
  return () => {
    setBookingDraft(null);
    store.addAnother();
    navigate("/welcome", { viewTransition: true });
  };
}

const whereKept: Record<ListedTrip["role"], string> = {
  device: "On this device only",
  owner: "Saved to your account",
  editor: "Shared with you",
};

export function TripList({ onPress }: { onPress?: () => void }) {
  const { state } = useTrips();
  const choose = useTripChoice();
  const openId = openTripId(state);
  const listed = everyTrip(state);
  if (listed.length === 0) return <p className="py-2 text-muted">No trips yet.</p>;
  return (
    <ul>
      {listed.map(({ id, trip, role }) => (
        <li
          key={id}
          className="flex min-h-[64px] items-center gap-3 border-line border-t py-2 first:border-t-0"
        >
          <CalendarDays aria-hidden="true" size={22} className="shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{tripName(trip.plan)}</p>
            <p className="text-muted text-sm">{whereKept[role]}</p>
          </div>
          {openId === id ? (
            <Badge tone="good">Open now</Badge>
          ) : (
            <Button
              onClick={() => {
                onPress?.();
                choose(id);
              }}
            >
              <span>
                Open <span className="sr-only">{tripName(trip.plan)}</span>
              </span>
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function OtherTrips() {
  const { state } = useTrips();
  if (everyTrip(state).length < 2) return null;
  return (
    <Section title="Your trips">
      <TripList />
    </Section>
  );
}

export function AddTrip({ onPress }: { onPress?: () => void }) {
  const { state } = useTrips();
  const { account } = useRememberedAccount();
  const addAnother = useAddAnother();
  if (account && !account.canCreateTrips)
    return (
      <p className="text-muted text-sm">
        You can open trips shared with you. Adding your own to your account needs an invite to the
        app.
      </p>
    );
  return (
    <Button
      onClick={() => {
        onPress?.();
        addAnother();
      }}
    >
      <Plus aria-hidden="true" size={20} />
      {isAddingTrip(state) ? "Carry on adding a trip" : "Add a trip"}
    </Button>
  );
}

export function AddAnotherTrip() {
  const { state } = useTrips();
  const { account } = useRememberedAccount();
  const addAnother = useAddAnother();
  if (account && !account.canCreateTrips) return null;
  return (
    <Button variant="onNight" onClick={addAnother}>
      <Plus aria-hidden="true" size={20} />
      {isAddingTrip(state) ? "Carry on adding a trip" : "Add another trip"}
    </Button>
  );
}

export function SaveOffer() {
  const { state, store } = useTrips();
  const { account } = useRememberedAccount();
  const onDevice = everyTrip(state).filter(({ role }) => role === "device");
  const [first, ...others] = onDevice;
  if (!account?.canCreateTrips || !first) return null;
  return (
    <div className="space-y-3">
      <p>
        {others.length > 0
          ? `${onDevice.length} of your trips are only on this device. Save them to your account to open them on your other devices too.`
          : `Your trip for ${tripName(first.trip.plan)} is only on this device. Save it to your account to open it on your other devices too.`}
      </p>
      <Button variant="primary" onClick={store.saveToAccount}>
        Save to my account
      </Button>
    </div>
  );
}

export function useSaveNotice(): string | null {
  const { state } = useTrips();
  const { account } = useRememberedAccount();
  const saved = openSaved(state);
  if (!saved) return "Saved on this device only.";
  if (!hasUnsent(state)) return null;
  if (!account) return "Saved on this device. Sign in again to send your changes to your account.";
  if (state.progress === "full")
    return "Saved on this device only. Your account is full, so delete a trip you no longer need.";
  return state.progress === "waiting" || state.progress === "retrying"
    ? "Saved on this device. We'll send it to your account when we can reach it."
    : null;
}

export function LostTrip() {
  const { state } = useTrips();
  if (!state.lostTrip) return null;
  return (
    <Section title="That trip has gone">
      <p>It was deleted, or it's no longer shared with you.</p>
    </Section>
  );
}

export function Clashes() {
  const { trip } = useTrip();
  const today = useToday();
  const { state, store } = useTrips();
  const clashes = openSaved(state)?.clashes ?? [];
  if (clashes.length === 0) return null;
  return (
    <Section title="Changed in two places">
      <p>This was changed here and somewhere else at the same time. Which should we keep?</p>
      <ul>
        {clashes.map((clash) => {
          const { subject, mine, theirs } = describeClash(clash, trip.plan);
          return (
            <li
              key={subjectOf(clash)}
              className="space-y-2 border-line border-t py-3 first:border-t-0"
            >
              <p className="font-semibold">{subject}</p>
              <p>Changed here: {mine}</p>
              <p>Changed somewhere else: {theirs}</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => store.keepMine(clash, today)}>
                  <span>
                    Keep the one from here<span className="sr-only"> for {subject}</span>
                  </span>
                </Button>
                <Button onClick={() => store.keepTheirs(clash)}>
                  <span>
                    Keep the other one<span className="sr-only"> for {subject}</span>
                  </span>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function describeBooking(booking: Booking | null | undefined, plan: Plan): string {
  if (!booking) return "removed";
  const { title, startsAt, durationMinutes } = booking;
  const partySize = bookingPartySize(plan, booking);
  return [
    title,
    formatDay(parisDate(startsAt)),
    formatParisTime(startsAt),
    `${durationMinutes} minutes`,
    partySize !== null && `for ${partySize}`,
  ]
    .filter(Boolean)
    .join(", ");
}

const describeVisit = ({
  dates,
  arrivesAt,
  leavesAt,
}: Pick<Plan, "dates" | "arrivesAt" | "leavesAt">) =>
  [
    dates ? tripName({ dates }) : "no dates",
    arrivesAt && `arriving ${formatParisTime(arrivesAt)}`,
    leavesAt && `leaving ${formatParisTime(leavesAt)}`,
  ]
    .filter(Boolean)
    .join(", ");

function describeClash(clash: Clash, plan: Plan) {
  if (clash.about === "dates")
    return {
      subject: isDayTrip(plan) ? "Trip date" : "Trip dates",
      mine: describeVisit(clash.mine),
      theirs: describeVisit(plan),
    };
  const theirs = plan.bookings.find(({ id }) => id === clash.id);
  return {
    subject: (theirs ?? clash.mine)?.title ?? "Booking",
    mine: describeBooking(clash.mine, plan),
    theirs: describeBooking(theirs, plan),
  };
}
