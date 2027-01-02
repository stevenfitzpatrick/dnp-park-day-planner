# 9. A person's day is a list of quick entries, shown inside a trip

**Decision.** "Your day" on Now, Today and Trip joins two things: what a person adds with a tap (a
ride just done, a restaurant, a show to catch) and the trip's bookings. Entries belong to the person,
like [favourites](0007-personal-favourites.md), but always show inside a trip.

- **Every save has a trip.** Saving something on a day with no trip starts a trip of just that day,
  with the same people as the open trip, and says so. Undo takes the trip away again. The trip is saved
  to the account of someone who can create trips there, and otherwise stays on the device, which can
  hold several. This replaced asking first, because saves outside a trip were confusing.
- **Deleting or leaving a trip deletes what was saved on its days,** unless another trip has that day.
  Entries on a day with no trip, such as older ones, stay hidden until the day has one.
- **+ in the footer adds a ride as done now.** On Rides, + first asks whether they have just been on it or
  hope to ride it ([decision 11](0011-ride-wish-list.md)). Food, shows and anything typed in ask for today's time,
  filled in with the show's start, the restaurant's opening if that is later, or now. A time that has
  passed goes in as done. Everything can be undone, and a time can be changed afterwards.
- **A visit opens on today's trip,** or on the next one once the open one is over.
- **An entry stores** its day, time, kind, whether it is done or planned, whether it was suggested or
  added by hand, the live feed's id for the place, and its name, so an old day still reads well after a ride closes.
- **Plans tick themselves off.** A show counts as done once its length in the live feed has
  passed, any other plan with a time 30 minutes after it starts, and a booking once its own length has
  passed. A show with no known length also gets 30 minutes. Plans with no time wait for a tap.
- **On a shared trip each person sees only their own entries.** Bookings are shared as before.
- **Before a trip starts, + asks which day.** "Let's go" on Now is about right
  now, so it always means today and never asks which day.
- **The planner reads it.** Rides done today are only suggested again once nothing else is left, a meal eaten counts as lunch or
  dinner, and a plan with a time is something to be on time for. "Let's go" on the
  What's next card adds the suggestion as a plan, and it isn't suggested again while it is planned.
- **Now lists the next stop twice,** in the top card and first in Your day, so Your day never looks
  empty while something is planned.
- **"Going again"** ticks the ride off and makes the same ride the next stop.
- **"Other ideas" keeps the plan.** It only stops being the next stop, except that a ride with no time goes
  back on the wish list. Which entry is the next stop, and
  which bookings were ticked off early, are kept for that day.
  Since 2 January 2027 they are kept in the account too, so they follow someone who is signed in to
  their other devices. Like the day itself, they are theirs alone, not shared with others on the trip.

**Saving.** Signed out, entries stay in the browser. Signing in adds them to the account, one row
each, and signing out takes them off the device. Changes made without signal are sent later.
