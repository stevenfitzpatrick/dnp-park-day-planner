# 4. Google sign-in, invitations and one saved copy per trip

**Decision.** People sign in with Google through Better Auth. There are two kinds of invitation: to
the app, from its owner, which allows creating trips; and to one trip, from the person who created
it. The API is `apps/api`: Hono, Drizzle and PostgreSQL on Neon.

- **An invitation is an address, checked on every request.** Nothing is copied to a membership table,
  so deleting one row ends access, even for someone already signed in. Someone removed from the app
  is remembered as removed, so another family's trip can't let them back in. The trips they created are
  deleted straight away, for everyone on them.
- **The app's owner gets no special access to other families' trips.** They get the same 404 as
  anyone else.
- **A trip's plan is one JSON document with a revision number.** Saving names the revision it was
  based on, and gets a 409 with the newer plan if that has moved on. The phone combines the two.
  Edits to different things are both kept. If the trip's dates or one booking changed in two places,
  the trip shows the version already saved and asks which to keep.
- **Saving is a choice for a trip already on the device,** and automatic for one added while signed
  in.
- **The phone chooses a trip's ID**, so sending the same new trip twice saves it once.
- **Google's tokens and picture are never stored.** An adult's height is never stored either.
- **Only three Better Auth routes are served:** starting sign-in, coming back from Google and signing
  out. The rest answer 404.
- **Errors are logged by name only.** Database errors quote the data being saved.
- **Sharing never reveals who already uses the app.** A trip's owner sees someone's name, and that
  they joined, only once that person has accepted the trip.
- **A shared trip has to be accepted.** Until then the person sees only who is asking and the dates,
  and can't open the trip. Accepting shows their name and address to everyone on it, and the screen
  says so first.
- **An unused trip invite stops working after 14 days,** in case the address was mistyped. Adding the
  person again starts it afresh. The owner sees the address back before it is saved, and can cancel.
- **Favourite rides are saved for a person, not a trip.** See [decision 7](0007-personal-favourites.md).
- **What can be saved has limits.** A trip is up to 30 days, 20 people and 200 bookings, and each person
  can send 300 requests a minute. Limits apply when saving, never when reading, so tightening one can't
  hide a saved trip.
- **We send no email.** The owner passes on a link to the sign-in page, which holds nothing secret.
- **Guests can leave a trip.** Only its owner can add or remove people.

**Why Better Auth and not our own.** Sessions and Google's sign-in steps are easy to get subtly
wrong. It has needed security fixes, so keep it up to date and keep its unused features off.

**One function, built by us.** Vercel compiles each package's TypeScript but not the imports between
our packages, so `apps/api` is bundled into one file and `apps/web/api/index.js` only points at it.

**Cost.** A few database reads per request. Neon's HTTP driver has no multi-step transactions, so
each change must be safe if it stops half way: remove access first, then tidy up. A first
sign-in that stops half way leaves a person with no Google account attached, who could never sign in
again, so each return from Google first deletes any of those more than a minute old.

**When a plan's shape changes,** raise `PLAN_VERSION` in `packages/trip` and migrate saved plans.
