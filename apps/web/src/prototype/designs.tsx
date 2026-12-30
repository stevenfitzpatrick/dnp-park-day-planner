import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  CloudCheck,
  CloudOff,
  Plus,
  Smartphone,
  UserPlus,
  UserRound,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTrip } from "../state/trip-context.tsx";
import { Button, Panel, ToggleChoice } from "../ui/controls.tsx";
import { Section } from "../ui/layout.tsx";
import { mayCreate, people, startAdding } from "./account.ts";
import { useAccount } from "./account-context.tsx";
import {
  AddTrip,
  Face,
  PeopleOnTrip,
  SignedInAs,
  SignIn,
  TripList,
  tripName,
  useListedTrips,
  useStatusWords,
} from "./parts.tsx";

function AccountBody({ onPress }: { onPress: () => void }) {
  const { person } = useAccount();
  if (!person) return <SignIn onPress={onPress} />;
  return (
    <div className="space-y-2">
      <TripList onPress={onPress} />
      <AddTrip onPress={onPress} />
      <SignedInAs person={person} />
    </div>
  );
}

export function HeaderAccount() {
  const { store, person } = useAccount();
  const [open, setOpen] = useState(false);
  if (store.design !== "2") return null;
  return (
    <>
      <Button variant="onNight" onClick={() => setOpen(true)}>
        {person ? (
          <span aria-hidden="true" className="min-w-5 font-bold">
            {people[person].name[0]}
          </span>
        ) : (
          <UserRound aria-hidden="true" size={20} />
        )}
        <span className="sr-only">
          {person ? `Your account and trips, ${people[person].name}` : "Sign in"}
        </span>
      </Button>
      <Panel title={person ? "Your trips" : "Sign in"} open={open} onOpenChange={setOpen}>
        <AccountBody onPress={() => setOpen(false)} />
      </Panel>
    </>
  );
}

function ShareButton({ place }: { place: "middle" | "bottom" }) {
  const { openTrip, person } = useAccount();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="onNight" onClick={() => setOpen(true)}>
        <UserPlus aria-hidden="true" size={18} /> {openTrip?.owner === person ? "Share" : "People"}
      </Button>
      <Panel title="People on this trip" place={place} open={open} onOpenChange={setOpen}>
        <PeopleOnTrip />
      </Panel>
    </>
  );
}

function TripSwitch() {
  const { person, openTrip } = useAccount();
  const { trip } = useTrip();
  const [open, setOpen] = useState(false);
  const isOwn = trip.stage === "own";
  const label = !person
    ? isOwn
      ? "On this phone only"
      : "Sign in"
    : isOwn
      ? tripName(trip)
      : "Your trips";
  const Icon = !person && isOwn ? Smartphone : CalendarDays;
  return (
    <>
      <Button variant="onNight" onClick={() => setOpen(true)}>
        <Icon aria-hidden="true" size={18} /> {label} <ChevronDown aria-hidden="true" size={18} />
      </Button>
      {openTrip && <ShareButton place="bottom" />}
      <Panel
        title={person ? "Choose a trip" : "Keep your trip safe"}
        place="bottom"
        open={open}
        onOpenChange={setOpen}
      >
        <AccountBody onPress={() => setOpen(false)} />
      </Panel>
    </>
  );
}

export function UnderTitle() {
  const { store, openTrip } = useAccount();
  const content =
    store.design === "3" ? (
      <TripSwitch />
    ) : store.design === "2" && openTrip ? (
      <ShareButton place="middle" />
    ) : null;
  return content && <div className="flex flex-wrap gap-2 pt-1 pr-24 desk:pr-0">{content}</div>;
}

export function BackToTrips() {
  return (
    <Link
      viewTransition
      to="/trip"
      className="-ml-1 inline-flex min-h-[44px] items-center gap-1 font-semibold"
    >
      <ChevronLeft aria-hidden="true" size={20} /> My trips
    </Link>
  );
}

function Cards() {
  const { person, openTrip } = useAccount();
  const [sharing, setSharing] = useState(false);
  if (!person)
    return (
      <Section title="Save and share your trip">
        <SignIn />
      </Section>
    );
  return (
    <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
      <Section title="Your trips">
        <TripList />
        <AddTrip />
        <SignedInAs person={person} />
      </Section>
      {openTrip && (
        <Section
          title="Shared with"
          action={
            <Button variant="quiet" onClick={() => setSharing(!sharing)}>
              {sharing ? "Close" : "See or add people"}
            </Button>
          }
        >
          {sharing ? (
            <PeopleOnTrip />
          ) : (
            <p className="text-muted">
              {openTrip.guests.length === 0
                ? "Nobody yet."
                : `${openTrip.guests.length} ${openTrip.guests.length === 1 ? "person" : "people"}`}
            </p>
          )}
        </Section>
      )}
    </div>
  );
}

function Strip() {
  const { store, person, openTrip, change } = useAccount();
  const listed = useListedTrips();
  const navigate = useNavigate();
  const words = useStatusWords();
  const { trip } = useTrip();
  const Icon = openTrip ? CloudCheck : CloudOff;
  const changer = openTrip && people[openTrip.changedBy];
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="flex items-center gap-3 rounded-3xl border border-line bg-surface px-[16px] py-2">
        <Icon aria-hidden="true" size={24} className="shrink-0 text-accent" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {trip.stage === "own" ? words : person ? "No trip open" : "Not signed in"}
          </p>
          <p className="text-muted text-sm">
            {changer
              ? `Last changed by ${openTrip.changedBy === person ? "you" : changer.name}`
              : "Invited people can sign in to share a trip"}
          </p>
        </div>
        {person ? (
          <Button onClick={() => setOpen(true)}>
            {people[person].name}
            <span className="sr-only">, your account</span>
          </Button>
        ) : (
          <SignIn short />
        )}
        {person && (
          <Panel title={people[person].name} open={open} onOpenChange={setOpen}>
            <SignedInAs person={person} />
          </Panel>
        )}
      </div>
      {person && listed.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <ToggleChoice
            label="Trip"
            options={listed.map(({ id, trip: listedTrip }) => ({ id, name: tripName(listedTrip) }))}
            value={store.openId ?? ""}
            onChange={(id) => change((now) => ({ ...now, openId: id }))}
          />
          {mayCreate(store) && (
            <Button
              variant="quiet"
              onClick={() => {
                change(startAdding);
                navigate("/welcome", { viewTransition: true });
              }}
            >
              <Plus aria-hidden="true" size={18} /> Add a trip
            </Button>
          )}
        </div>
      )}
    </>
  );
}

export function TripTop() {
  const { store, openTrip } = useAccount();
  switch (store.design) {
    case "1":
      return <Cards />;
    case "4":
      return (
        openTrip && (
          <Section title="Who can open this trip">
            <PeopleOnTrip />
          </Section>
        )
      );
    case "5":
      return <Strip />;
    default:
      return null;
  }
}

export function WhoCanOpen(): ReactNode {
  const { store, openTrip } = useAccount();
  if (store.design !== "5" || !openTrip) return null;
  return (
    <div className="mt-4 border-line border-t pt-3">
      <h3 className="font-bold">Can open this trip</h3>
      <PeopleOnTrip />
    </div>
  );
}

export function TripsPage({ empty }: { empty: ReactNode }) {
  const { person, change, isAdding } = useAccount();
  const listed = useListedTrips();
  const navigate = useNavigate();
  return (
    <>
      {!person && (
        <Section title="One trip, on everyone's phone">
          <SignIn />
        </Section>
      )}
      <ul className="grid gap-4 empty:hidden desk:grid-cols-2 desk:gap-6">
        {listed.map(({ id, trip, from, faces }) => {
          const [day, month] = tripName({
            ...trip,
            plan: {
              ...trip.plan,
              dates: trip.plan.dates && { ...trip.plan.dates, last: trip.plan.dates.first },
            },
          }).split(" ");
          return (
            <li key={id} className="flex overflow-hidden rounded-3xl border border-line bg-surface">
              <div
                aria-hidden="true"
                className="grid w-[84px] shrink-0 content-center justify-items-center bg-linear-to-br from-night to-dusk text-white"
              >
                <span className="font-bold text-3xl">{day}</span>
                <span>{month?.slice(0, 3)}</span>
              </div>
              <div className="min-w-0 flex-1 p-[16px]">
                <h2 className="font-bold text-lg">{tripName(trip)}</h2>
                <p className="wrap-anywhere text-muted text-sm">{from}</p>
                <div className="flex items-center justify-between pt-2">
                  <div className="flex -space-x-2">
                    {faces.map((name) => (
                      <Face key={name} name={name} />
                    ))}
                  </div>
                  <Button
                    variant="primary"
                    onClick={() => {
                      change((now) => ({ ...now, openId: id }));
                      navigate("/trip/open", { viewTransition: true });
                    }}
                  >
                    Open <span className="sr-only">{tripName(trip)}</span>
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {listed.length === 0 || isAdding ? empty : person && <AddTrip />}
      {person && <SignedInAs person={person} />}
    </>
  );
}
