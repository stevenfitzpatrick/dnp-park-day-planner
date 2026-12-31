# 9. A person's day is a list of one-tap entries, separate from the trip

**Decision.** "Your day" on Now, Today and Trip joins two things: what a person adds with a tap (a
ride just done, a restaurant, a show to catch) and the trip's bookings. Entries belong to the person,
like [favourites](0007-personal-favourites.md), and work without a trip.

- **One tap, no form.** Rides and open restaurants go in as done now. Shows go in at their start time,
  and restaurants that open later go in as plans with no time. Everything can be undone, and an
  entry's time can be changed afterwards.
- **An entry stores** its day, time, kind, whether it is done or planned, the live feed's id for the
  place, and its name, so an old day still reads well after a ride closes.
- **Plans tick themselves off.** A show counts as done once its length in the live feed has
  passed, any other plan with a time 30 minutes after it starts, and a booking once its own length has
  passed. A show with no known length also gets 30 minutes. Plans with no time wait for a tap.
- **On a shared trip each person sees only their own entries.** Bookings are shared as before.
- **Before a trip starts, + asks which day.** Without a trip, the first + offers to start one for
  today, once. In every other case it adds to today straight away. "Let's go" on Now is about right
  now, so it always means today and never asks which day.
- **The planner reads it.** Rides done today are only suggested again once nothing else is left, a meal eaten counts as lunch or
  dinner, and a plan with a time is something to be on time for. "Let's go" on the
  What's next card adds the suggestion as a plan, and it isn't suggested again while it is planned.
- **"Other ideas" keeps the plan.** It only stops being the next stop. Which entry is the next stop, and
  which bookings were ticked off early, are kept for that day on the device, not in the account.

**Saving.** Signed out, entries stay in the browser. Signing in adds them to the account, one row
each, and signing out takes them off the device. Changes made without signal are sent later.
