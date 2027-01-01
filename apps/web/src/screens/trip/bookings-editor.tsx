import {
  formatDay,
  formatParisTime,
  listDays,
  parisDate,
  parisTimeToInstantOrNull,
  type Snapshot,
} from "@planner/planning-engine";
import { sampleSnapshot } from "@planner/planning-engine/fixtures";
import { MapPin, Plus, Utensils } from "lucide-react";
import { type ReactNode, type SubmitEvent, useState } from "react";
import { flushSync } from "react-dom";
import {
  characterRestaurants,
  fireworks,
  type Place,
  restaurants,
  shows,
} from "../../data/places.ts";
import { useCurrentTime } from "../../state/clock.ts";
import { useClosedToday } from "../../state/restaurants-on.ts";
import { type Booking, bookingPartySize, newBookingDay } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { Button, ConfirmButton, SelectField, TextField } from "../../ui/controls.tsx";
import { NumberField, TimeField } from "../../ui/date-and-number-fields.tsx";
import { focusFirstError, focusOnMount } from "../../ui/focus.ts";
import { RoundIcon } from "../../ui/hotel-art.tsx";
import { Badge } from "../../ui/layout.tsx";
import { RestaurantBadge } from "../../ui/restaurant-art.tsx";
import { type BookingDraft, useBookingDraft } from "./booking-draft.tsx";

type Kind = Booking["kind"];

type KindDetails = {
  add: string;
  heading: string;
  name: string;
  places: Place[];
  forPeople: boolean;
  duration: number;
  early: number;
};

const kinds: Record<Kind, KindDetails> = {
  meal: {
    add: "Table",
    heading: "table booking",
    name: "Restaurant",
    places: restaurants,
    forPeople: true,
    duration: 60,
    early: 10,
  },
  "character-meal": {
    add: "Character meal",
    heading: "character meal",
    name: "Restaurant",
    places: characterRestaurants,
    forPeople: true,
    duration: 90,
    early: 10,
  },
  show: {
    add: "Show",
    heading: "show booking",
    name: "Show",
    places: shows,
    forPeople: false,
    duration: 30,
    early: 20,
  },
  fireworks: {
    add: "Fireworks",
    heading: "fireworks booking",
    name: "Fireworks",
    places: fireworks,
    forPeople: false,
    duration: 30,
    early: 30,
  },
  "character-meet": {
    add: "Character meet",
    heading: "character meet",
    name: "Character",
    places: [],
    forPeople: false,
    duration: 15,
    early: 10,
  },
  "premier-access": {
    add: "Premier Access",
    heading: "Premier Access booking",
    name: "Ride",
    places: sampleSnapshot.activities,
    forPeople: false,
    duration: 15,
    early: 5,
  },
};
const kindOrder = [
  "meal",
  "character-meal",
  "show",
  "fireworks",
  "character-meet",
  "premier-access",
] as const;

const ELSEWHERE = "elsewhere";

const newDraft = (kind: Kind, day: string, partySize: number): BookingDraft => ({
  id: null,
  kind,
  title: "",
  day,
  startedOnDay: day,
  time: "",
  choice: kinds[kind].places.length > 0 ? "" : ELSEWHERE,
  placeId: "",
  areaId: "",
  durationMinutes: kinds[kind].duration,
  arrivalBufferMinutes: kinds[kind].early,
  partySize: kind === "character-meal" ? partySize : null,
});

export const toDraft = ({ startsAt, ...booking }: Booking): BookingDraft => ({
  ...booking,
  day: parisDate(startsAt),
  startedOnDay: parisDate(startsAt),
  time: formatParisTime(startsAt),
  choice: kinds[booking.kind].places.find((p) => p.id === booking.placeId)?.id ?? ELSEWHERE,
});

export function BookingsEditor({ children }: { children?: ReactNode }) {
  const { trip, snapshot, dispatch } = useTrip();
  const { bookings, dates } = trip.plan;
  const [draft, setDraft] = useBookingDraft();
  const [justOpened, setJustOpened] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const finish = (message: string) => {
    setDraft(null);
    setJustOpened(false);
    setAnnouncement(message);
  };

  const open = (next: BookingDraft) => {
    setJustOpened(true);
    setDraft(next);
  };

  if (draft)
    return (
      <BookingForm
        draft={draft}
        setDraft={setDraft}
        takesFocus={justOpened}
        onCancel={() => finish("Booking not changed.")}
        onSave={(booking) => {
          dispatch({ type: "save-booking", booking });
          finish(`Saved ${booking.title}.`);
        }}
      />
    );

  const outsideDates = (day: string) => dates !== null && (day < dates.first || day > dates.last);
  return (
    <>
      <p
        ref={announcement ? focusOnMount : undefined}
        key={announcement}
        tabIndex={-1}
        className="mb-2 text-muted text-sm"
      >
        {announcement || (bookings.length === 0 && "Nothing booked yet.")}
      </p>
      <ul>
        {bookings.map((booking) => {
          const day = parisDate(booking.startsAt);
          const partySize = bookingPartySize(trip.plan, booking);
          const spoken = <span className="sr-only">{booking.title}</span>;
          return (
            <li key={booking.id} className="border-line border-t py-2 first:border-t-0">
              <p className="wrap-anywhere font-semibold first-letter:uppercase">{booking.title}</p>
              <p className="text-muted text-sm">
                {formatDay(day)}, {formatParisTime(booking.startsAt)},{" "}
                {placeName(snapshot, booking.areaId)}
                {partySize !== null && `, for ${partySize}`}
              </p>
              {outsideDates(day) && <Badge tone="warn">Outside your trip dates</Badge>}
              <div className="-mx-3 flex flex-wrap">
                <Button variant="quiet" onClick={() => open(toDraft(booking))}>
                  <span>Change {spoken}</span>
                </Button>
                <RemoveBooking
                  booking={booking}
                  onRemoved={() => setAnnouncement(`Removed ${booking.title}.`)}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <NewBookingChoice day={newBookingDay(trip)} onChoose={open} />
      {children}
    </>
  );
}

export function RemoveBooking({
  booking: { id, title },
  onRemoved,
}: {
  booking: Booking;
  onRemoved: () => void;
}) {
  const { dispatch } = useTrip();
  return (
    <ConfirmButton
      label={
        <span>
          Remove <span className="sr-only">{title}</span>
        </span>
      }
      title="Remove this booking?"
      description={`This takes ${title} out of your plan here. It doesn't cancel the booking itself.`}
      confirmLabel="Remove"
      onConfirm={() => {
        dispatch({ type: "remove-booking", id });
        onRemoved();
      }}
    />
  );
}

export function NewBookingChoice({
  day,
  onChoose,
}: {
  day: string;
  onChoose: (draft: BookingDraft) => void;
}) {
  const { party } = useTrip().trip.plan;
  return (
    <fieldset>
      <legend className="mb-2 font-medium">Add a booking</legend>
      <div className="flex flex-wrap gap-2">
        {kindOrder.map((kind) => (
          <Button key={kind} onClick={() => onChoose(newDraft(kind, day, party.length))}>
            <Plus aria-hidden="true" size={18} /> {kinds[kind].add}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

function placeName({ areas, parks }: Snapshot, areaId: string): string {
  const area = areas.find((a) => a.id === areaId);
  const park = parks.find((p) => p.id === area?.parkId);
  return [area?.name, park?.name].filter(Boolean).join(", ");
}

const listedPlaces = ({ areas, parks }: Snapshot, places: Place[]) =>
  [...parks, { id: "resort", name: "Outside the parks" }].flatMap((park) =>
    places
      .filter((place) => areas.find((area) => area.id === place.areaId)?.parkId === park.id)
      .map(({ id, name, group = park.name }) => ({ id, name, group })),
  );

type BookingErrors = { [field in "choice" | "title" | "time" | "areaId"]?: string | undefined };

export function BookingForm({
  draft,
  setDraft,
  takesFocus,
  asksDay = true,
  onSave,
  onCancel,
}: {
  draft: BookingDraft;
  setDraft: (draft: BookingDraft) => void;
  takesFocus: boolean;
  asksDay?: boolean;
  onSave: (booking: Booking) => void;
  onCancel: () => void;
}) {
  const { trip, snapshot } = useTrip();
  const [errors, setErrors] = useState<BookingErrors>({});
  const change = (part: Partial<BookingDraft>) => {
    setDraft({ ...draft, ...part });
    const cleared = Object.keys(part).map((field) => [field, undefined]);
    setErrors({ ...errors, ...Object.fromEntries(cleared) });
  };
  const words = kinds[draft.kind];
  const asksDetails = draft.kind !== "meal";
  const now = useCurrentTime();
  const today = parisDate(now);
  const isRestaurantToday = words.forPeople && draft.day === today;
  const closedToday = useClosedToday(today, now, isRestaurantToday);
  const saved = trip.plan.bookings.find(({ id }) => id === draft.id);
  const isSavedToday = saved !== undefined && parisDate(saved.startsAt) === today;
  const isClosed = ({ id, idOnToday = "" }: Place) =>
    closedToday.has(idOnToday) && !(isSavedToday && saved.placeId === id);
  const closedChoice = words.places.find((place) => place.id === draft.choice && isClosed(place));
  const closedProblem =
    closedChoice && `${closedChoice.name} is closed today. Choose another restaurant or day.`;
  const { dates } = trip.plan;
  const tripDays = dates ? listDays(dates.first, dates.last) : [];
  const days = tripDays.includes(draft.startedOnDay) ? tripDays : [draft.startedOnDay, ...tripDays];

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { day, startedOnDay: _, time, choice, ...booking } = draft;
    const title = booking.title.trim();
    const startsAt = parisTimeToInstantOrNull(day, time);
    if (title && startsAt && booking.areaId && !closedChoice) {
      const id = booking.id ?? crypto.randomUUID();
      onSave({ ...booking, id, title, startsAt, placeId: booking.placeId || booking.areaId });
      return;
    }
    flushSync(() =>
      setErrors({
        choice: choice ? undefined : "Choose one, or pick Somewhere else.",
        title: title ? undefined : "Add a name.",
        time: startsAt ? undefined : "Add the start time.",
        areaId: booking.areaId ? undefined : "Choose an area, so we can work out the walk.",
      }),
    );
    focusFirstError(form);
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-3">
      <h3 ref={takesFocus ? focusOnMount : undefined} tabIndex={-1} className="font-bold">
        {draft.id === null ? "Add" : "Change"} a {words.heading}
      </h3>
      {words.places.length > 0 && (
        <SelectField
          labelAbove={words.forPeople}
          label={words.name}
          value={closedChoice ? "" : draft.choice}
          error={closedProblem ?? errors.choice}
          options={[
            {
              id: "",
              name: "Choose one",
              ...(words.forPeople && { icon: <RoundIcon icon={Utensils} /> }),
            },
            ...listedPlaces(
              snapshot,
              words.places.filter((place) => !isClosed(place)),
            ).map((place) => ({
              ...place,
              ...(words.forPeople && { icon: <RestaurantBadge place={place} size={32} /> }),
            })),
            {
              id: ELSEWHERE,
              name: "Somewhere else",
              ...(words.forPeople && { icon: <RoundIcon icon={MapPin} /> }),
            },
          ]}
          onChange={(choice) => {
            const place = words.places.find((p) => p.id === choice);
            change({
              choice,
              title: place?.name ?? "",
              placeId: place?.id ?? "",
              areaId: place?.areaId ?? "",
            });
          }}
        />
      )}
      {draft.choice === ELSEWHERE ? (
        <>
          <TextField
            label={words.places.length > 0 ? "Name" : words.name}
            value={draft.title}
            error={errors.title}
            onChange={(title) => change({ title })}
          />
          <SelectField
            label="Where"
            value={draft.areaId}
            options={[
              { id: "", name: "Choose an area" },
              ...listedPlaces(
                snapshot,
                snapshot.areas.map((area) => ({ ...area, areaId: area.id })),
              ),
            ]}
            error={errors.areaId}
            onChange={(areaId) => change({ areaId, placeId: "" })}
          />
        </>
      ) : (
        draft.areaId &&
        !closedChoice && (
          <p className="text-muted text-sm">In {placeName(snapshot, draft.areaId)}</p>
        )
      )}
      {asksDay && days.length > 1 && (
        <SelectField
          label="Day"
          value={draft.day}
          options={days.map((day) => ({ id: day, name: formatDay(day) }))}
          onChange={(day) => change({ day })}
        />
      )}
      <TimeField
        label="Starts at"
        value={draft.time}
        error={errors.time}
        onChange={(time) => change({ time })}
      />
      {asksDetails && (
        <>
          {words.forPeople && (
            <NumberField
              label="People"
              value={draft.partySize}
              min={1}
              max={20}
              onChange={(partySize) => change({ partySize })}
            />
          )}
          <NumberField
            label="Lasts about"
            unit="min"
            value={draft.durationMinutes}
            min={5}
            max={300}
            step={5}
            onChange={(durationMinutes) => {
              if (durationMinutes !== null) change({ durationMinutes });
            }}
          />
          <NumberField
            label="Arrive early by"
            unit="min"
            value={draft.arrivalBufferMinutes}
            min={0}
            max={90}
            step={5}
            onChange={(arrivalBufferMinutes) => {
              if (arrivalBufferMinutes !== null) change({ arrivalBufferMinutes });
            }}
          />
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary">
          Save booking
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
