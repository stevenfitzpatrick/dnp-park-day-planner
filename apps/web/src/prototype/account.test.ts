import { describe, expect, it } from "vitest";
import { newTrip, tripReducer } from "../state/trip.ts";
import {
  finishAdding,
  maySignIn,
  newStore,
  openTripOf,
  people,
  removeOpenTrip,
  savePhoneTrip,
  share,
  shareProblem,
  shouldOfferToSave,
  signIn,
  signOut,
  startAdding,
  stopAdding,
  tripsFor,
  withChanges,
} from "./account.ts";

const fresh = () => newStore("2", new Date("2030-01-06T12:00:00Z"));
const draft = tripReducer(newTrip, {
  type: "set-visit",
  dates: { first: "2030-06-03", last: "2030-06-05" },
  arrivesAt: null,
  leavesAt: null,
});
const withPhoneTrip = () => finishAdding(startAdding(fresh()), draft);
const sharedWithSam = () => share(savePhoneTrip(signIn(withPhoneTrip(), "alex")), people.sam.email);

describe("the pretend account", () => {
  it("offers to save a trip added before signing in", () => {
    const signedIn = signIn(withPhoneTrip(), "alex");
    expect(shouldOfferToSave(withPhoneTrip())).toBe(false);
    expect(shouldOfferToSave(signedIn)).toBe(true);
    const saved = savePhoneTrip(signedIn);
    expect(saved.phoneTrip).toBeNull();
    expect(tripsFor(saved).map(({ owner }) => owner)).toEqual(["robin", "alex"]);
  });

  it("lets someone who isn't invited in only once a trip is shared with them", () => {
    expect(maySignIn(fresh(), "sam")).toBe(false);
    const asSam = signIn(signOut(sharedWithSam()), "sam");
    expect(maySignIn(sharedWithSam(), "sam")).toBe(true);
    expect(tripsFor(asSam)).toHaveLength(1);
    expect(shouldOfferToSave({ ...asSam, phoneTrip: draft })).toBe(false);
  });

  it("shows everyone on a trip the changes one person makes", () => {
    const store = sharedWithSam();
    const changed = tripReducer(openTripOf(store), {
      type: "set-party-size",
      kind: "child",
      count: 2,
    });
    const asSam = signIn(signOut(withChanges(store, changed)), "sam");
    expect(openTripOf(asSam).plan.party).toEqual(changed.plan.party);
  });

  it("only takes a guest off a trip when they leave, but deletes it for its creator", () => {
    const left = removeOpenTrip(signIn(signOut(sharedWithSam()), "sam"));
    expect(tripsFor(left, "sam")).toEqual([]);
    expect(tripsFor(left, "alex")).toHaveLength(2);
    expect(tripsFor(removeOpenTrip(sharedWithSam()), "sam")).toEqual([]);
  });

  it("returns to the trip that was open when adding another is cancelled", () => {
    const store = withPhoneTrip();
    expect(stopAdding(startAdding(store)).openId).toBe(store.openId);
  });

  it("explains an address it can't share with", () => {
    const [open] = tripsFor(sharedWithSam(), "sam");
    if (!open) throw new Error("Sam has no trip");
    expect(shareProblem(open, "sam")).toBe("Enter a full email address.");
    expect(shareProblem(open, "ALEX@example.com")).toBe("That's your own address.");
    expect(shareProblem(open, people.sam.email)).toBe("They're already on this trip.");
    expect(shareProblem(open, "new@example.com")).toBeUndefined();
  });
});
