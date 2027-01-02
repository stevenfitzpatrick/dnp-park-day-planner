import { formatDay, parisDate } from "@planner/planning-engine";
import { Check, Clock3, Send, Share2, UserPlus, Users, X } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { useRememberedAccount } from "@/features/auth/state/account.ts";
import { Button, IconButton } from "@/shared/components/ui/button.tsx";
import { ConfirmButton } from "@/shared/components/ui/confirm-button.tsx";
import { Panel } from "@/shared/components/ui/dialog.tsx";
import { EmailField } from "@/shared/components/ui/field.tsx";
import { notify } from "@/shared/components/ui/notices.tsx";
import { focusOnMount } from "@/shared/utils/focus.ts";
import { canSend, sendLink } from "@/shared/utils/send-link.ts";
import { useTrip, useTrips } from "../state/trip-context.tsx";
import type { SavedTrip } from "../state/trip-library.ts";
import {
  addPerson,
  loadPeople,
  type Refusal,
  readEmail,
  removePerson,
  type TripPeople,
  type TripPerson,
} from "../state/trip-people.ts";
import { openSaved } from "../state/trip-store.ts";
import { SaveOffer, useSaveNotice } from "./trips.tsx";

const refusals: Record<Refusal, string> = {
  "already-yours": "That's your own address. Add the address of the person you're sharing with.",
  "too-many-people": "A trip can be shared with 20 people. Remove someone first.",
  "not-saved-yet": "This trip hasn't reached your account yet. Try again in a moment.",
  unreachable: "We couldn't reach your account. Check your signal and try again.",
};

export function ShareTrip() {
  const { trip } = useTrip();
  const { state } = useTrips();
  const { account } = useRememberedAccount();
  const [isOpen, setOpen] = useState(false);
  const saved = openSaved(state);
  if (!account || trip.stage !== "own" || !(saved || account.canCreateTrips)) return null;
  const isGuest = saved?.role === "editor";
  return (
    <>
      <Button variant="onNight" onClick={() => setOpen(true)}>
        {isGuest ? <Users aria-hidden="true" size={20} /> : <Share2 aria-hidden="true" size={20} />}
        {isGuest ? "Who's on this trip" : "Share trip"}
      </Button>
      <Panel
        title={isGuest ? "Who's on this trip" : "Share this trip"}
        open={isOpen}
        onOpenChange={setOpen}
      >
        {saved ? (
          <Sharing key={saved.id} saved={saved} onLeave={() => setOpen(false)} />
        ) : (
          <SaveOffer />
        )}
      </Panel>
    </>
  );
}

function Sharing({ saved, onLeave }: { saved: SavedTrip; onLeave: () => void }) {
  const [people, setPeople] = useState<TripPeople | Refusal | null>(null);
  const hasArrived = saved.revision > 0;
  const [openedWhileSaving] = useState(!hasArrived);
  const saveNotice = useSaveNotice();
  useEffect(() => {
    if (hasArrived) void loadPeople(saved.id).then(setPeople);
  }, [saved.id, hasArrived]);
  const retry = async () => {
    setPeople(null);
    setPeople(await loadPeople(saved.id));
  };

  if (!hasArrived)
    return (
      <p ref={focusOnMount} tabIndex={-1} role="status" className="outline-none">
        {saveNotice ?? "Saving this trip to your account…"}
      </p>
    );
  if (people === null) return <p role="status">Finding who's on this trip…</p>;
  if (typeof people === "string")
    return (
      <div className="space-y-3">
        <p role="alert">{refusals[people]}</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    );
  return saved.role === "owner" ? (
    <OwnerSharing
      tripId={saved.id}
      people={people}
      onPeople={setPeople}
      takesFocus={openedWhileSaving}
    />
  ) : (
    <GuestSharing tripId={saved.id} people={people} onLeave={onLeave} />
  );
}

function OwnerSharing({
  tripId,
  people,
  onPeople,
  takesFocus,
}: {
  tripId: string;
  people: TripPeople;
  onPeople: (people: TripPeople) => void;
  takesFocus: boolean;
}) {
  const { account } = useRememberedAccount();
  const [typed, setTyped] = useState("");
  const [checking, setChecking] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [isBusy, setBusy] = useState(false);
  const [news, setNews] = useState<{ id: number; text: string } | null>(null);
  const tell = (text: string) => setNews((last) => ({ id: (last?.id ?? 0) + 1, text }));

  const check = (event: FormEvent) => {
    event.preventDefault();
    const email = readEmail(typed);
    setNews(null);
    if (email === null) return setError("Type a full email address, such as name@example.com.");
    if (email === account?.email) return setError(refusals["already-yours"]);
    setError(undefined);
    setChecking(email);
  };
  const add = async (email: string) => {
    if (isBusy) return;
    setBusy(true);
    const answer = await addPerson(tripId, email);
    setBusy(false);
    setChecking(null);
    if (typeof answer === "string") return setError(refusals[answer]);
    onPeople(answer);
    setTyped("");
    tell(`${email} is added. Now send them the link, because the app doesn't email them.`);
  };
  const remove = async (person: TripPerson) => {
    if (!(await removePerson(tripId, person.id))) {
      if (!person.joined) tell(refusals.unreachable);
      return false;
    }
    onPeople({ ...people, people: people.people.filter(({ id }) => id !== person.id) });
    tell(
      person.joined
        ? `${person.name ?? person.email} can't see this trip any more.`
        : `The invite for ${person.email} is cancelled.`,
    );
    return true;
  };
  const link = `${window.location.origin}/sign-in`;
  const pass = async () => {
    const result = await sendLink({
      title: "Our park trip",
      text: "I've shared our park trip with you. Sign in with your Google account to see it.",
      url: link,
    });
    if (result === "copied") tell("Link copied. Paste it into a message to them.");
    if (result === "failed") tell(`We couldn't copy the link. It's ${link}`);
  };

  return (
    <div className="space-y-4">
      <p
        ref={takesFocus ? focusOnMount : undefined}
        tabIndex={-1}
        className="text-muted outline-none"
      >
        They sign in with Google and see this trip only. Everyone on it can change it, and changes
        reach you all.
      </p>
      <form noValidate onSubmit={check}>
        <EmailField
          label="Their Google email address"
          value={typed}
          error={error}
          onChange={(next) => {
            setTyped(next);
            setChecking(null);
            setError(undefined);
          }}
          action={
            checking === null && (
              <Button type="submit" variant="primary">
                <UserPlus aria-hidden="true" size={20} /> Add
              </Button>
            )
          }
        />
      </form>
      {checking !== null && (
        <div className="space-y-3 rounded-2xl bg-paper p-[16px]">
          <h3 ref={focusOnMount} tabIndex={-1} className="wrap-anywhere font-bold outline-none">
            Is {checking} right?
          </h3>
          <p className="text-sm">
            Whoever has that address can open this trip, with everyone's ages, heights and bookings.
          </p>
          <Button variant="primary" onClick={() => add(checking)}>
            {isBusy ? "Adding…" : "Yes, add them"}
          </Button>
        </div>
      )}
      {news && (
        <p
          key={news.id}
          ref={focusOnMount}
          tabIndex={-1}
          role="status"
          className="wrap-anywhere font-semibold outline-none"
        >
          {news.text}
        </p>
      )}
      <ul>
        <Row initial={account?.name} name="You" status="This is your trip" />
        {people.people.map((person) => (
          <OwnersRow key={person.id} person={person} onRemove={() => remove(person)} />
        ))}
      </ul>
      {people.people.length > 0 && (
        <div className="grid">
          <Button onClick={pass}>
            <Send aria-hidden="true" size={18} />{" "}
            {canSend() ? "Send them the link" : "Copy the link"}
          </Button>
        </div>
      )}
    </div>
  );
}

const inviteStatus = ({ inviteEnded, inviteEndsAt }: TripPerson) => {
  if (inviteEnded) return "Invite ended. Add them again to send a new one.";
  return inviteEndsAt
    ? `Hasn't joined yet. Invite ends ${formatDay(parisDate(inviteEndsAt))}`
    : "Hasn't joined yet";
};

function OwnersRow({ person, onRemove }: { person: TripPerson; onRemove: () => Promise<boolean> }) {
  const { email, name, joined } = person;
  if (!joined)
    return (
      <Row
        name={email}
        status={inviteStatus(person)}
        action={
          <IconButton variant="onCard" label={`Cancel the invite for ${email}`} onPress={onRemove}>
            <X aria-hidden="true" size={20} />
          </IconButton>
        }
      />
    );
  return (
    <Row
      initial={name ?? email}
      name={name ?? email}
      status={
        <>
          <Check aria-hidden="true" size={16} className="shrink-0" />
          <span className="min-w-0 wrap-anywhere">
            Joined{name !== null && name !== email && `, ${email}`}
          </span>
        </>
      }
      action={
        <ConfirmButton
          look="icon"
          label={
            <>
              <X aria-hidden="true" size={20} />
              <span className="sr-only">Remove {name ?? email}</span>
            </>
          }
          title={`Remove ${name ?? email}?`}
          description="They lose this trip on all their devices. Changes they made to it stay."
          confirmLabel="Remove"
          workingLabel="Removing…"
          problem={refusals.unreachable}
          onConfirm={onRemove}
        />
      }
    />
  );
}

function GuestSharing({
  tripId,
  people: { owner, people },
  onLeave,
}: {
  tripId: string;
  people: TripPeople;
  onLeave: () => void;
}) {
  const { store } = useTrips();
  const { account } = useRememberedAccount();
  const leave = async () => {
    if (!(await store.leave(tripId))) return false;
    onLeave();
    notify("success", "You've left the trip", "It's gone from your devices.");
    return true;
  };
  return (
    <div className="space-y-4">
      <ul>
        {owner && <Row initial={owner.name} name={owner.name} status="Created this trip" />}
        {people.map(({ id, name, email }) => (
          <Row
            key={id}
            initial={name ?? email}
            name={email === account?.email ? "You" : (name ?? email)}
            status="Joined"
          />
        ))}
      </ul>
      <ConfirmButton
        label="Leave this trip"
        title="Leave this trip?"
        description="It goes from all your devices. The trip itself stays as it is, and you'd need a new invite to come back."
        confirmLabel="Leave"
        workingLabel="Leaving…"
        problem={refusals.unreachable}
        onConfirm={leave}
      />
    </div>
  );
}

function Row({
  initial,
  name,
  status,
  action,
}: {
  initial?: string | undefined;
  name: string;
  status: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-4 border-line border-t py-2.5 first:border-t-0">
      <span
        aria-hidden="true"
        className={`grid size-[40px] shrink-0 place-items-center rounded-full font-bold ${initial ? "bg-accent text-on-accent" : "bg-paper text-muted"}`}
      >
        {initial ? [...initial][0]?.toUpperCase() : <Clock3 size={18} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="wrap-anywhere font-semibold">{name}</p>
        <p className="flex items-center gap-1 text-muted text-sm">{status}</p>
      </div>
      {action && <div className="-mr-2 shrink-0">{action}</div>}
    </li>
  );
}
