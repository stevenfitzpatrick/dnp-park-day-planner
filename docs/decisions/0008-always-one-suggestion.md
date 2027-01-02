# 8. Always one suggestion, from live data

**Decision.** `recommend()` compares everything on offer and gives one answer. With no location it can
now answer with a ride, a show, a parade, fireworks, a meal, the next booking, or the first ride to do when
the parks reopen. The Now screen uses it for everyone, and a trip adds heights, preferences and bookings.

The order is:

1. If the parks are closed, the ride with the longest usual queue at the next opening.
2. If it is nearly time for the next booking, go there. Otherwise stay with a plan or booking that has
   started, then with whatever they last said "Let's go" to.
3. Things that won't wait: fireworks from 60 minutes before, a parade from 30, then lunch (11:45 to 14:00) or
   dinner (18:00 to 20:30) unless one is eaten or booked.
4. The best ride. A show starting within 30 minutes beats it when the queues are long, or when it is the
   show's last time that day.
5. If every queue is over the family's limit, the shortest, saying so.

**It holds still.** What someone is reading stays until it closes, stops fitting, or something from steps
2 or 3 is due. "Other ideas" passes it over for an hour, then starts again when nothing is left. Skipping a
restaurant brings the next one, not a ride.

**One of each at mealtimes.** During the lunch and dinner times above, and only until they have eaten or
booked, the card also shows the best pick from the other side: a ride, show, parade or fireworks beside a
place to eat, or the other way round. Tapping it says "hungry" or "not hungry" and makes it the main
pick. The planner leads with that side for an hour, while plans, bookings and the next stop still come first. The
answer stays on the device with its time. It is not saved to the account or the trip.

**A yes holds too.** After "Let's go" the card says "Your next stop", with an "In your day" tag, until
"Done" or "Other ideas". A chosen ride that stops running stays and says so. Once a plan or booking
starts, the card says "Happening now" until it is over: 30 minutes for a plan, or the booking's own
length. A ride or meal with no time has no start we could know, so it waits for "Done".

**No invented walks.** We have no real walking times. The planner keeps 15 minutes for each walk, 10 for a
ride, 30 for a show and 40 for a meal, only to stay clear of the next booking. It never shows them. The last
ride done hints at which rides are near.

**Why.** Someone standing in a park needs one clear answer at any time of day. "Let's go" adds
it to their day as coming up, and they tick it off once it is done. Ignoring it is fine too.

**To review with the owner.** Every number above, and the weights in `config.ts`, are first guesses.

**Cost.** The sample day with its made-up walks now runs only in the Playground and the tests. "We're tired"
only changed the walks, so it left the Now screen.
