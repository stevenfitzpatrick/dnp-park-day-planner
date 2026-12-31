import { formatDay, formatParisTime, formatTripLength } from "@planner/planning-engine";
import { Coffee, type LucideIcon, Sparkles, Ticket } from "lucide-react";
import { type Hotel, hotels } from "../../data/places.ts";
import type { Member, Plan, Stay } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { Button } from "../../ui/controls.tsx";
import { HotelPicture } from "../../ui/hotel-art.tsx";
import { DoneButton, EditablePart } from "./editable-part.tsx";
import { PartyFields } from "./party-fields.tsx";
import { ExtrasFields, HotelField, NOT_STAYING } from "./stay-fields.tsx";
import { VisitForm } from "./visit-form.tsx";

export function TripSummary({ datesReceived }: { datesReceived: number | undefined }) {
  const { plan } = useTrip().trip;
  const hotel = hotels.find(({ id }) => id === plan.stay.hotelId);
  return (
    <section className="min-w-0 rounded-3xl border border-line bg-surface">
      {hotel && <HotelPicture hotel={hotel} shape="banner" />}
      <div className="divide-y divide-line px-card *:py-4 *:last:pb-card">
        <EditablePart
          part="hotel"
          name="Hotel"
          Heading="h2"
          title={hotelTitle(hotel, plan.stay)}
          form={(done) => (
            <>
              <HotelField />
              <DoneButton onPress={done} />
            </>
          )}
        >
          {plan.dates && (
            <p className="text-muted">{formatTripLength(plan.dates.first, plan.dates.last)}</p>
          )}
        </EditablePart>
        <EditablePart
          part="dates"
          name="Dates"
          Heading="h3"
          form={(done) => (
            <VisitForm key={datesReceived} onSubmitted={done}>
              <div className="grid pt-2 desk:flex">
                <Button type="submit" variant="primary">
                  Done
                </Button>
              </div>
            </VisitForm>
          )}
        >
          <Dates plan={plan} />
        </EditablePart>
        <EditablePart
          part="people"
          name="Who's going"
          Heading="h3"
          form={(done) => (
            <>
              <PartyFields />
              <DoneButton onPress={done} />
            </>
          )}
        >
          <People party={plan.party} />
        </EditablePart>
        <EditablePart
          part="extras"
          name="Tickets and extras"
          Heading="h3"
          form={(done) => (
            <>
              <ExtrasFields />
              <DoneButton onPress={done} />
            </>
          )}
        >
          <Extras stay={plan.stay} />
        </EditablePart>
      </div>
    </section>
  );
}

function hotelTitle(hotel: Hotel | undefined, { hotelId }: Stay): string {
  if (hotel) return hotel.name;
  return hotelId === NOT_STAYING ? "Not staying over" : "Hotel not chosen yet";
}

function Dates({ plan: { dates, arrivesAt, leavesAt } }: { plan: Plan }) {
  if (!dates) return <p className="text-muted">Dates not added yet</p>;
  return (
    <div className="@container">
      <dl className="grid gap-3 @min-[13rem]:grid-cols-[repeat(2,auto)]">
        <DateEnd label="Arrive" day={dates.first} at={arrivesAt} />
        <DateEnd label="Leave" day={dates.last} at={leavesAt} />
      </dl>
    </div>
  );
}

function DateEnd({ label, day, at }: { label: string; day: string; at: string | null }) {
  const [weekday, ...date] = formatDay(day).split(" ");
  return (
    <div className="border-line @min-[13rem]:not-first:border-l @min-[13rem]:not-first:pl-3">
      <dt className="text-muted text-sm">{label}</dt>
      <dd>
        <span className="block font-bold text-2xl leading-tight">{date.join(" ")}</span>{" "}
        <span className="block">{weekday}</span>{" "}
        <span className="block text-muted text-sm">
          {at ? `About ${formatParisTime(at)}` : "Time not added"}
        </span>
      </dd>
    </div>
  );
}

const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function People({ party }: { party: Member[] }) {
  const children = party.filter(({ kind }) => kind === "child");
  const adults = countOf(party.length - children.length, "adult", "adults");
  return (
    <>
      <p className="font-semibold">
        {children.length > 0
          ? `${adults}, ${countOf(children.length, "child", "children")}`
          : adults}
      </p>
      {children.length > 0 && (
        <ul className="text-muted text-sm">
          {children.map(({ id, label, ageYears, heightCm }) => (
            <li key={id}>
              {label}: {ageYears === null ? "age not added" : `age ${ageYears}`},{" "}
              {heightCm === null ? "height not added" : `${heightCm} cm`}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const ticketWords = { "one-park": "One park a day", "both-parks": "Both parks, same day" };
const breakfastWords = {
  hotel: "Breakfast at the hotel",
  parks: "Breakfast in the parks or Village",
  none: "Breakfast not included",
};

function Extras({ stay: { hotelId, ticket, breakfast, extraMagicTime } }: { stay: Stay }) {
  return (
    <ul className="space-y-2">
      <Extra
        icon={Ticket}
        answer={ticket && ticketWords[ticket]}
        missing="Park tickets not added"
      />
      {hotelId !== NOT_STAYING && (
        <>
          <Extra
            icon={Coffee}
            answer={breakfast && breakfastWords[breakfast]}
            missing="Breakfast not added"
          />
          <Extra
            icon={Sparkles}
            answer={
              extraMagicTime === null
                ? null
                : extraMagicTime
                  ? "Extra Magic Time included"
                  : "No Extra Magic Time"
            }
            missing="Extra Magic Time not added"
          />
        </>
      )}
    </ul>
  );
}

function Extra({
  icon: Icon,
  answer,
  missing,
}: {
  icon: LucideIcon;
  answer: string | null;
  missing: string;
}) {
  return (
    <li className="flex items-center gap-3">
      <Icon aria-hidden="true" size={20} className="shrink-0 text-accent" />
      {answer ?? <span className="text-muted">{missing}</span>}
    </li>
  );
}
