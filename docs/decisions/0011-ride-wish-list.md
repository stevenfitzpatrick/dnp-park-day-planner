# 11. A ride wish list for the whole trip

**Decision.** A person can keep the rides they still hope to do on a trip. A wish belongs to the trip, and
its day is optional. It shows as "Hoping to ride" inside the day, on Today and under each day on Trip.

- **A missed ride moves on by itself.** A wish for a day that has passed counts for today and says which
  day it came from. Once the trip is over it stops showing.
- **Doing the ride takes it off the list,** and Undo puts it back.
- **Any-day rides show on days in their park,** and together under "Any day" on Trip.
- **Wishes replace rides planned with no time.** Both meant "some time that day", and only one of them
  carried over. Old ones for a day other than today become wishes when the app opens. A ride with
  a time, or one they said "Let's go" to, is still a plan. "Other ideas" on that ride makes it a wish.
- **The star stays as it was.** It means a ride someone always likes, on any trip. A wish is for this trip.
- **+ on Rides now asks,** because "just been on it" and "want to ride it" are both likely. That is one more
  tap than before, to revisit if it confuses people. + in the footer still adds a ride as done in one tap.
- **Each choice in + is a row that says what it does,** such as "Add to today's wish list". Day buttons alone
  didn't say what a tap would do. Other days are one step further in.
- **Wishes are personal,** like [the rest of the day](0009-a-day-timeline.md). Others on a shared trip don't see
  them, and deleting or leaving the trip deletes them.

**In "What's next".** A wish adds 45 points and one for today 55, where a favourite adds 30. They never add
up. Each minute the queue is longer than usual takes one point off a wish, so a wished ride with a bad queue
waits for a better time. Heights, closures, bookings and the longest queue the family accepts still win.

**To review with the owner.** Those weights are first guesses.
