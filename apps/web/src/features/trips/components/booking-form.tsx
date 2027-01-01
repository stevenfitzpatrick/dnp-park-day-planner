import {
  formatDay,
  listDays,
  parisDate,
  parisTimeToInstantOrNull,
  type Snapshot,
} from "@planner/planning-engine";
import { MapPin, Utensils } from "lucide-react";
import { type SubmitEvent, useState } from "react";
import { flushSync } from "react-dom";
import { RestaurantBadge } from "@/features/dining/components/restaurant-art.tsx";
import { useClosedToday } from "@/features/dining/hooks/use-restaurants-on.ts";
import type { Place } from "@/services/themeparks/catalog/places.ts";
import { Button } from "@/shared/components/ui/button.tsx";
import { TextField } from "@/shared/components/ui/field.tsx";
import { NumberField } from "@/shared/components/ui/number-field.tsx";
import { RoundIcon } from "@/shared/components/ui/round-icon.tsx";
import { SelectField } from "@/shared/components/ui/select.tsx";
import { TimeField } from "@/shared/components/ui/time-field.tsx";
import { useCurrentTime } from "@/shared/hooks/clock.ts";
import { focusFirstError, focusOnMount } from "@/shared/utils/focus.ts";
import type { BookingDraft } from "../state/booking-draft.tsx";
import { useTrip } from "../state/trip-context.tsx";
import { ELSEWHERE, kinds } from "../utils/booking-draft.ts";
import type { Booking } from "../utils/trip.ts";

export function placeName({ areas, parks }: Snapshot, areaId: string): string {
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
