import { formatDay, formatParisTime, formatTripLength } from "@planner/planning-engine";
import { Coffee, type LucideIcon, Pencil, Sparkles, Ticket } from "lucide-react";
import { type ReactNode, useState } from "react";
import { type Hotel, hotels } from "../../data/places.ts";
import { isDayTrip, type Member, type Plan, type Stay } from "../../state/trip.ts";
import { useTrip } from "../../state/trip-context.tsx";
import { IconButton } from "../../ui/controls.tsx";
import { HotelPicture } from "../../ui/hotel-art.tsx";
import { dayTripParkWords } from "./park-choice.tsx";
import { isSleepingOver, NOT_STAYING } from "./stay-fields.tsx";
import { TripEditor, useLinkedPart } from "./trip-editor.tsx";
import { ChosenPreferences } from "./trip-preferences.tsx";

export function TripSummary({ datesReceived }: { datesReceived: number | undefined }) {
  const { plan } = useTrip().trip;
  const linkedPart = useLinkedPart();
  const [isEditing, setEditing] = useState(linkedPart !== undefined);
  const [hasEdited, setHasEdited] = useState(false);
  const isDay = isDayTrip(plan);
  const hotel = isDay ? undefined : hotels.find(({ id }) => id === plan.stay.hotelId);
  return (
    <section className="min-w-0 rounded-3xl border border-line bg-surface">
      {hotel && <HotelPicture hotel={hotel} shape="banner" />}
      {isEditing ? (
        <TripEditor
          datesReceived={datesReceived}
          startAt={hasEdited ? undefined : linkedPart}
          onDone={() => {
            setEditing(false);
            setHasEdited(true);
          }}
        />
      ) : (
        <div className="divide-y divide-line px-card *:py-4 *:last:pb-card">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="wrap-anywhere font-bold text-title text-xl">
                {isDay ? "Day trip" : hotelTitle(hotel, plan.stay)}
              </h2>
              {plan.dates && !isDay && (
                <p className="mt-1 text-muted">
                  {formatTripLength(plan.dates.first, plan.dates.last)}
                </p>
              )}
            </div>
            <div className="-my-2 -mr-2 shrink-0">
              <IconButton
                variant="onCard"
                label="Edit trip"
                takesFocus={hasEdited}
                onPress={() => setEditing(true)}
              >
                <Pencil aria-hidden="true" size={20} />
              </IconButton>
            </div>
          </div>
          <Part name="Dates">
            <Dates plan={plan} />
          </Part>
          <Part name="Who's going">
            <People party={plan.party} />
          </Part>
          <Part name={isDay ? "Tickets" : "Tickets and extras"}>
            <Extras plan={plan} />
          </Part>
          <Part name="Preferences">
            <ChosenPreferences />
          </Part>
        </div>
      )}
    </section>
  );
}

const Part = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <h3 className="sr-only">{name}</h3>
    {children}
  </div>
);

function hotelTitle(hotel: Hotel | undefined, { hotelId }: Stay): string {
  if (hotel) return hotel.name;
  return hotelId === NOT_STAYING ? "Not staying over" : "Hotel not chosen yet";
}

function Dates({ plan: { dates, arrivesAt, leavesAt } }: { plan: Plan }) {
  if (!dates) return <p className="text-muted">Dates not added yet</p>;
  if (isDayTrip({ dates })) {
    const times = [
      arrivesAt && `arrive about ${formatParisTime(arrivesAt)}`,
      leavesAt && `leave about ${formatParisTime(leavesAt)}`,
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <>
        <p>
          <DayWords day={dates.first} />
        </p>
        <p className="text-muted text-sm first-letter:uppercase">{times || "Times not added"}</p>
      </>
    );
  }
  return (
    <div className="@container">
      <dl className="grid gap-3 @min-[13rem]:grid-cols-[repeat(2,auto)]">
        <DateEnd label="Arrive" day={dates.first} at={arrivesAt} />
        <DateEnd label="Leave" day={dates.last} at={leavesAt} />
      </dl>
    </div>
  );
}

function DayWords({ day }: { day: string }) {
  const [weekday, ...date] = formatDay(day).split(" ");
  return (
    <>
      <span className="block font-bold text-2xl leading-tight">{date.join(" ")}</span>{" "}
      <span className="block">{weekday}</span>
    </>
  );
}

function DateEnd({ label, day, at }: { label: string; day: string; at: string | null }) {
  return (
    <div className="border-line @min-[13rem]:not-first:border-l @min-[13rem]:not-first:pl-3">
      <dt className="text-muted text-sm">{label}</dt>
      <dd>
        <DayWords day={day} />{" "}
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

function Extras({ plan }: { plan: Plan }) {
  const { ticket, breakfast, extraMagicTime } = plan.stay;
  return (
    <ul className="space-y-2">
      <Extra
        icon={Ticket}
        answer={isDayTrip(plan) ? dayTripParkWords(plan) : ticket && ticketWords[ticket]}
        missing={isDayTrip(plan) ? "Parks not decided yet" : "Park tickets not added"}
      />
      {isSleepingOver(plan) && (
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
