# 7. Favourite rides belong to a person, not a trip

**Decision.** Favourites are chosen on the Rides screen and belong to the person, who can use them
without a trip. "Never suggest" and the other preferences stay on the trip.

- **Signed in, each favourite is one row:** the person, the ride and when it was added. Signed out,
  they are only in the browser, and signing in adds them to the account.
- **Rides are saved under the live feed's ids,** so any ride in the list can be a favourite, not only
  the ones in the made-up park.
- **Favourites picked on a saved trip moved to the person who created it,** because nothing recorded
  who picked them. Those on a trip kept only in the browser move the first time the app opens.
- **A change made without signal is kept and sent later.** Each one says "on" or "off" for one ride,
  so sending it twice is harmless.
- **On a shared trip, each person's suggestions use their own favourites,** so two people can be shown
  different rides.
- **A ride slides into or out of the favourites as soon as its star is pressed.** The owner chose this
  over keeping it still until the next sort.

**Plan version 2** drops favourites from the plan. Version 1 plans still open, and lose the unused
list the next time they are saved.
