import { addMinutes, parisDate, parisTimeToInstant } from "@planner/planning-engine";
import { z } from "zod";
import { newTrip, type Trip, tripReducer, tripSchema } from "../state/trip.ts";

export const people = {
  alex: { name: "Alex", email: "alex@example.com", invited: true, note: "Invited to the app" },
  robin: {
    name: "Robin",
    email: "robin@example.com",
    invited: true,
    note: "Another family, also invited to the app",
  },
  sam: {
    name: "Sam",
    email: "sam@example.com",
    invited: false,
    note: "Not invited. Gets in once someone shares a trip with them",
  },
};

const personSchema = z.enum(["alex", "robin", "sam"]);
export type PersonId = z.infer<typeof personSchema>;
export const personIds = personSchema.options;

export const designs = ["1", "2", "3", "4", "5"] as const;
const designSchema = z.enum(designs);
export type Design = z.infer<typeof designSchema>;

const savedTripSchema = z.object({
  id: z.string(),
  owner: personSchema,
  guests: z.array(z.object({ email: z.string(), joined: z.boolean() })),
  changedBy: personSchema,
  trip: tripSchema,
});
export type SavedTrip = z.infer<typeof savedTripSchema>;

export const storeSchema = z.object({
  design: designSchema,
  person: personSchema.nullable(),
  openId: z.string().nullable(),
  returnTo: z.string().nullable(),
  keepOnPhone: z.boolean(),
  phoneTrip: tripSchema.nullable(),
  saved: z.array(savedTripSchema),
});
export type Store = z.infer<typeof storeSchema>;

export const PHONE = "phone";
export const ADDING = "adding";

export const toDesign = (value: string | null): Design | undefined =>
  designSchema.safeParse(value).data;

const addDays = (day: string, count: number) =>
  parisDate(addMinutes(parisTimeToInstant(day, "12:00"), count * 24 * 60));

const madeUpTrip = (today: string): Trip => {
  const party = tripReducer(newTrip, { type: "set-party-size", kind: "child", count: 1 });
  const dates = { first: addDays(today, 70), last: addDays(today, 72) };
  const dated = tripReducer(party, { type: "set-visit", dates, arrivesAt: null, leavesAt: null });
  return tripReducer({ ...dated, day: today }, { type: "finish-setup" });
};

export const newStore = (design: Design, now = new Date()): Store => ({
  design,
  person: null,
  openId: null,
  returnTo: null,
  keepOnPhone: false,
  phoneTrip: null,
  saved: [
    {
      id: "robins-trip",
      owner: "robin",
      guests: [{ email: people.alex.email, joined: false }],
      changedBy: "robin",
      trip: madeUpTrip(parisDate(now.toISOString())),
    },
  ],
});

const isGuest = (saved: SavedTrip, id: PersonId) =>
  saved.guests.some(({ email }) => email === people[id].email);

export const tripsFor = (store: Store, id: PersonId | null = store.person): SavedTrip[] =>
  id === null ? [] : store.saved.filter((saved) => saved.owner === id || isGuest(saved, id));

export const mayCreate = (store: Store) => store.person === null || people[store.person].invited;

export function openTripOf(store: Store): Trip {
  if (store.openId === PHONE) return store.phoneTrip ?? newTrip;
  return tripsFor(store).find(({ id }) => id === store.openId)?.trip ?? newTrip;
}

/** Copies what the screens have changed back into the trip that is open. */
export function withChanges(store: Store, trip: Trip): Store {
  if (trip.stage !== "own") return store;
  if (store.openId === PHONE) return { ...store, phoneTrip: trip };
  const { person } = store;
  if (!person) return store;
  return {
    ...store,
    saved: store.saved.map((saved) => {
      if (saved.id !== store.openId) return saved;
      const changed = JSON.stringify(saved.trip.plan) !== JSON.stringify(trip.plan);
      return { ...saved, trip, changedBy: changed ? person : saved.changedBy };
    }),
  };
}

const firstTrip = (store: Store) => (store.phoneTrip ? PHONE : (tripsFor(store)[0]?.id ?? null));

export const maySignIn = (store: Store, id: PersonId) =>
  people[id].invited || tripsFor(store, id).length > 0;

export function signIn(store: Store, id: PersonId): Store {
  const { email } = people[id];
  const next: Store = {
    ...store,
    person: id,
    keepOnPhone: false,
    saved: store.saved.map((saved) => ({
      ...saved,
      guests: saved.guests.map((guest) =>
        guest.email === email ? { ...guest, joined: true } : guest,
      ),
    })),
  };
  return { ...next, openId: firstTrip(next) };
}

export const signOut = (store: Store): Store => ({
  ...store,
  person: null,
  openId: store.phoneTrip ? PHONE : null,
});

export const shouldOfferToSave = (store: Store) =>
  store.person !== null && store.phoneTrip !== null && !store.keepOnPhone && mayCreate(store);

const addSaved = (store: Store, owner: PersonId, trip: Trip): Store => {
  const id = crypto.randomUUID();
  return {
    ...store,
    openId: id,
    saved: [...store.saved, { id, owner, guests: [], changedBy: owner, trip }],
  };
};

export const savePhoneTrip = (store: Store): Store =>
  store.person && store.phoneTrip
    ? { ...addSaved(store, store.person, store.phoneTrip), phoneTrip: null }
    : store;

export const startAdding = (store: Store): Store => ({
  ...store,
  openId: ADDING,
  returnTo: store.openId === ADDING ? store.returnTo : store.openId,
});

export const stopAdding = (store: Store): Store => ({
  ...store,
  openId: store.returnTo,
  returnTo: null,
});

export function finishAdding(store: Store, draft: Trip): Store {
  const trip = tripReducer(draft, { type: "finish-setup" });
  if (trip.stage !== "own") return store;
  const next = { ...store, returnTo: null };
  return store.person
    ? addSaved(next, store.person, trip)
    : { ...next, phoneTrip: trip, openId: PHONE };
}

const changeOpen = (store: Store, change: (saved: SavedTrip) => SavedTrip): Store => ({
  ...store,
  saved: store.saved.map((saved) => (saved.id === store.openId ? change(saved) : saved)),
});

export const share = (store: Store, email: string): Store =>
  changeOpen(store, (saved) => ({ ...saved, guests: [...saved.guests, { email, joined: false }] }));

export const stopSharing = (store: Store, email: string): Store =>
  changeOpen(store, (saved) => ({
    ...saved,
    guests: saved.guests.filter((guest) => guest.email !== email),
  }));

export function removeOpenTrip(store: Store): Store {
  const { person, openId } = store;
  const next: Store =
    openId === PHONE
      ? { ...store, phoneTrip: null }
      : {
          ...store,
          saved: store.saved
            .filter((saved) => saved.id !== openId || saved.owner !== person)
            .map((saved) =>
              saved.id === openId && person
                ? {
                    ...saved,
                    guests: saved.guests.filter(({ email }) => email !== people[person].email),
                  }
                : saved,
            ),
        };
  return { ...next, openId: firstTrip(next) };
}

export function shareProblem(open: SavedTrip, address: string): string | undefined {
  const email = address.trim().toLowerCase();
  if (!z.email().safeParse(email).success) return "Enter a full email address.";
  if (email === people[open.owner].email) return "That's your own address.";
  if (open.guests.some((guest) => guest.email === email)) return "They're already on this trip.";
  return undefined;
}
