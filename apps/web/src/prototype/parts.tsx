import { formatDay } from "@planner/planning-engine";
import { CalendarDays, Mail, Plus, UserPlus } from "lucide-react";
import { type SubmitEvent, useState } from "react";
import { useNavigate } from "react-router";
import type { Trip } from "../state/trip.ts";
import { useTrip } from "../state/trip-context.tsx";
import { Button, ConfirmButton, EmailField } from "../ui/controls.tsx";
import { Badge, Section } from "../ui/layout.tsx";
import {
  mayCreate,
  type PersonId,
  PHONE,
  people,
  share,
  shareProblem,
  signOut,
  startAdding,
  stopSharing,
} from "./account.ts";
import { useAccount } from "./account-context.tsx";

const shortDay = (day: string) => formatDay(day).replace(/^\w+ /, "");

export function tripName({ plan }: Trip): string {
  if (!plan.dates) return "Trip";
  const { first, last } = plan.dates;
  const [day, month] = shortDay(first).split(" ");
  if (first === last) return shortDay(first);
  return shortDay(last).endsWith(` ${month}`)
    ? `${day} to ${shortDay(last)}`
    : `${shortDay(first)} to ${shortDay(last)}`;
}

export const nameOf = (email: string): string =>
  Object.values(people).find((person) => person.email === email)?.name ?? email;

export function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function Face({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-[36px] shrink-0 place-items-center rounded-full border-2 border-surface bg-accent font-bold text-on-accent"
    >
      {name[0]?.toUpperCase()}
    </span>
  );
}

export function SignIn({ short = false, onPress }: { short?: boolean; onPress?: () => void }) {
  const { setSigningIn } = useAccount();
  const press = () => {
    onPress?.();
    setSigningIn(true);
  };
  if (short)
    return (
      <Button onClick={press}>
        <GoogleMark /> Sign in
      </Button>
    );
  return (
    <div className="space-y-2">
      <p>Open your trip on any phone, and share it with the people going with you.</p>
      <div className="grid">
        <Button onClick={press}>
          <GoogleMark /> Sign in with Google
        </Button>
      </div>
      <p className="text-muted text-sm">
        Only people who have been invited can sign in. The rest of the app works without it.
      </p>
    </div>
  );
}

export function SignedInAs({ person }: { person: PersonId }) {
  const { change } = useAccount();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <p className="text-muted text-sm">Signed in as {people[person].email}</p>
      <Button variant="quiet" onClick={() => change(signOut)}>
        Sign out
      </Button>
    </div>
  );
}

export function AddTrip({ primary = false, onPress }: { primary?: boolean; onPress?: () => void }) {
  const { change, store } = useAccount();
  const navigate = useNavigate();
  if (!mayCreate(store))
    return (
      <p className="py-2 text-muted text-sm">
        You can open trips shared with you. Adding your own needs an invite to the app.
      </p>
    );
  return (
    <div className="grid">
      <Button
        variant={primary ? "primary" : "secondary"}
        onClick={() => {
          onPress?.();
          change(startAdding);
          navigate("/welcome", { viewTransition: true });
        }}
      >
        <Plus aria-hidden="true" size={20} /> Add a trip
      </Button>
    </div>
  );
}

export type ListedTrip = { id: string; trip: Trip; from: string; faces: string[] };

export function useListedTrips(): ListedTrip[] {
  const { store, trips, person } = useAccount();
  return [
    ...(store.phoneTrip
      ? [{ id: PHONE, trip: store.phoneTrip, from: "On this phone only", faces: [] }]
      : []),
    ...trips.map(({ id, trip, owner, guests }) => ({
      id,
      trip,
      from:
        owner !== person
          ? `Shared by ${people[owner].name}`
          : guests.length === 0
            ? "Your trip"
            : `Your trip, shared with ${guests.length === 1 ? nameOf(guests[0]?.email ?? "") : `${guests.length} people`}`,
      faces: [
        people[owner].name,
        ...guests.filter(({ joined }) => joined).map(({ email }) => nameOf(email)),
      ],
    })),
  ];
}

export function TripList({ onPress }: { onPress?: () => void }) {
  const { store, change } = useAccount();
  const listed = useListedTrips();
  if (listed.length === 0) return <p className="py-2 text-muted">No trips yet.</p>;
  return (
    <ul>
      {listed.map(({ id, trip, from }) => (
        <li
          key={id}
          className="flex min-h-[64px] items-center gap-3 border-line border-t py-2 first:border-t-0"
        >
          <CalendarDays aria-hidden="true" size={22} className="shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{tripName(trip)}</p>
            <p className="wrap-anywhere text-muted text-sm">{from}</p>
          </div>
          {store.openId === id ? (
            <Badge tone="good">Open now</Badge>
          ) : (
            <Button
              onClick={() => {
                onPress?.();
                change((now) => ({ ...now, openId: id }));
              }}
            >
              Open <span className="sr-only">{tripName(trip)}</span>
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

export function PeopleOnTrip() {
  const { openTrip, person, change } = useAccount();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [said, setSaid] = useState("");
  if (!openTrip) return <SignIn />;
  const isOwner = openTrip.owner === person;
  const owner = people[openTrip.owner];
  const add = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const problem = shareProblem(openTrip, email);
    setError(problem);
    if (problem) return;
    const address = email.trim().toLowerCase();
    change((now) => share(now, address));
    setEmail("");
    setSaid(`${address} added. Now send them the link.`);
  };
  return (
    <div>
      <ul>
        <li className="flex min-h-[60px] items-center gap-3 py-2">
          <Face name={owner.name} />
          <div>
            <p className="font-semibold">{owner.name}</p>
            <p className="text-muted text-sm">
              {isOwner ? "You created this trip" : "Created this trip"}
            </p>
          </div>
        </li>
        {openTrip.guests
          .filter(({ joined }) => isOwner || joined)
          .map((guest) => (
            <li
              key={guest.email}
              className="flex min-h-[60px] flex-wrap items-center gap-x-3 gap-y-1 border-line border-t py-2"
            >
              {guest.joined ? (
                <Face name={nameOf(guest.email)} />
              ) : (
                <span className="grid size-[36px] shrink-0 place-items-center rounded-full border border-field border-dashed text-muted">
                  <Mail aria-hidden="true" size={18} />
                </span>
              )}
              <div className="min-w-0 flex-1 basis-36">
                <p className="wrap-anywhere font-semibold">
                  {guest.joined ? nameOf(guest.email) : guest.email}
                </p>
                <p className="wrap-anywhere text-muted text-sm">
                  {guest.joined ? guest.email : "Not signed in yet"}
                </p>
              </div>
              {isOwner && (
                <div className="flex items-center gap-1">
                  {guest.joined ? (
                    <Badge tone="good">Joined</Badge>
                  ) : (
                    <Button
                      onClick={() =>
                        setSaid("In the real app this opens your phone's share menu with the link.")
                      }
                    >
                      Send link
                    </Button>
                  )}
                  <ConfirmButton
                    label={
                      <>
                        Remove <span className="sr-only">{guest.email}</span>
                      </>
                    }
                    title={`Remove ${nameOf(guest.email)}?`}
                    description="They lose this trip straight away, on every phone they use."
                    confirmLabel="Remove"
                    onConfirm={() => change((now) => stopSharing(now, guest.email))}
                  />
                </div>
              )}
            </li>
          ))}
      </ul>
      {isOwner && (
        <form noValidate onSubmit={add} className="space-y-2 border-line border-t pt-3">
          <div className="flex flex-wrap items-start gap-2">
            <EmailField
              label="Their Google email address"
              value={email}
              error={error}
              onChange={(next) => {
                setEmail(next);
                setError(undefined);
              }}
            />
            <div className="self-end">
              <Button type="submit" variant="primary">
                <UserPlus aria-hidden="true" size={18} /> Add
              </Button>
            </div>
          </div>
          <p className="text-muted text-sm">
            They sign in with Google using that address. They can see and change this trip, and
            nothing else.
          </p>
          <p className="rounded-xl bg-paper p-3 text-sm">
            <strong>To test:</strong> add sam@example.com, sign out, then sign in as Sam.
          </p>
        </form>
      )}
      <p role="status" className="pt-2 font-semibold text-good text-sm empty:hidden">
        {said}
      </p>
    </div>
  );
}

export function useStatusWords(): string {
  const { store, person, openTrip } = useAccount();
  const { trip } = useTrip();
  if (openTrip) {
    if (openTrip.owner !== person) return `Shared by ${people[openTrip.owner].name}.`;
    return openTrip.guests.length === 0
      ? "Saved to your account."
      : `Saved, and shared with ${openTrip.guests.length === 1 ? nameOf(openTrip.guests[0]?.email ?? "") : `${openTrip.guests.length} people`}.`;
  }
  return trip.stage === "own" && store.openId === PHONE
    ? "Saved on this phone only."
    : "Your dates, group and bookings.";
}

export function NoTrip() {
  const { isAdding, stopAdding } = useAccount();
  const navigate = useNavigate();
  if (isAdding)
    return (
      <Section title="You're part way through adding a trip">
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="primary" onClick={() => navigate("/welcome", { viewTransition: true })}>
            Carry on
          </Button>
          <Button onClick={stopAdding}>Don't add it</Button>
        </div>
      </Section>
    );
  return (
    <Section title="No trip yet">
      <p className="mb-3">
        Add your dates, who's going and what you've booked. It takes a few short questions, and you
        can skip any of them.
      </p>
      <AddTrip primary />
    </Section>
  );
}
