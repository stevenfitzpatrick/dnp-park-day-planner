import { CircleQuestionMark, House } from "lucide-react";
import { hotels } from "../../data/places.ts";
import { isDayTrip, type Plan, type Stay } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { SelectField, ToggleChoice } from "../../ui/controls.tsx";
import { HotelBadge, HotelPicture, RoundIcon } from "../../ui/hotel-art.tsx";

export const NOT_STAYING = "none";

export const isSleepingOver = (plan: Plan): boolean =>
  !isDayTrip(plan) && plan.stay.hotelId !== NOT_STAYING;

const stays = [
  { id: "", name: "Not sure yet", icon: <RoundIcon icon={CircleQuestionMark} /> },
  ...hotels.map(({ id, name }) => ({ id, name, icon: <HotelBadge hotelId={id} /> })),
  { id: NOT_STAYING, name: "Not staying over", icon: <RoundIcon icon={House} /> },
];

const answers = [
  { id: "unknown", name: "Not sure" },
  { id: "yes", name: "Yes" },
  { id: "no", name: "No" },
] as const;

const breakfasts: { id: NonNullable<Stay["breakfast"]> | "unknown"; name: string }[] = [
  { id: "unknown", name: "Not sure" },
  { id: "hotel", name: "At the hotel" },
  { id: "parks", name: "Parks or Village" },
  { id: "none", name: "Not included" },
];

const tickets: { id: NonNullable<Stay["ticket"]> | "unknown"; name: string }[] = [
  { id: "unknown", name: "Not sure" },
  { id: "one-park", name: "One park a day" },
  { id: "both-parks", name: "Both parks, same day" },
];

const dayTripTickets: typeof tickets = [
  { id: "unknown", name: "Not sure" },
  { id: "one-park", name: "One park" },
  { id: "both-parks", name: "Both parks" },
];

function YesNoField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
}) {
  return (
    <ToggleChoice
      showLabel
      label={label}
      value={value === null ? "unknown" : value ? "yes" : "no"}
      options={answers}
      onChange={(answer) => onChange(answer === "unknown" ? null : answer === "yes")}
    />
  );
}

export function StayFields() {
  const { plan } = useTrip().trip;
  if (isDayTrip(plan)) return <ExtrasFields />;
  const chosenHotel = hotels.find((hotel) => hotel.id === plan.stay.hotelId);
  return (
    <div className="space-y-4">
      <HotelField />
      {chosenHotel && <HotelPicture hotel={chosenHotel} />}
      <ExtrasFields />
    </div>
  );
}

function useStay() {
  const { trip, dispatch } = useTrip();
  const setStay = (change: Partial<Stay>) => dispatch({ type: "set-stay", change });
  return { plan: trip.plan, stay: trip.plan.stay, setStay };
}

export function HotelField() {
  const { stay, setStay } = useStay();
  return (
    <SelectField
      labelAbove
      label="Hotel"
      value={stay.hotelId ?? ""}
      options={stays}
      onChange={(id) => {
        const hotel = hotels.find((h) => h.id === id);
        setStay({
          hotelId: id || null,
          extraMagicTime: hotel ? hotel.hasExtraMagicTime : id === NOT_STAYING ? false : null,
          breakfast: id === NOT_STAYING ? "none" : null,
        });
      }}
    />
  );
}

export function ExtrasFields() {
  const { plan, stay, setStay } = useStay();
  return (
    <div className="space-y-4">
      {isSleepingOver(plan) && (
        <>
          <YesNoField
            label="Extra Magic Time"
            value={stay.extraMagicTime}
            onChange={(extraMagicTime) => setStay({ extraMagicTime })}
          />
          <p className="text-muted text-sm">
            Early entry to the parks. We fill this in from your hotel, so check it against your
            booking.
          </p>
          <ToggleChoice
            showLabel
            label="Breakfast in your meal plan"
            value={stay.breakfast ?? "unknown"}
            options={breakfasts}
            onChange={(breakfast) =>
              setStay({ breakfast: breakfast === "unknown" ? null : breakfast })
            }
          />
        </>
      )}
      <ToggleChoice
        showLabel
        label="Park tickets"
        value={stay.ticket ?? "unknown"}
        options={isDayTrip(plan) ? dayTripTickets : tickets}
        onChange={(ticket) => setStay({ ticket: ticket === "unknown" ? null : ticket })}
      />
    </div>
  );
}
