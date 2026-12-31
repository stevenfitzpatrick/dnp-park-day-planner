# 6. Suggest a ride without a trip, and value a usually long queue

[Decision 8](0008-always-one-suggestion.md) builds on this. Trips now use the same live suggestion.

**Decision.** The planner accepts "no location". It then ranks rides by their queue alone and gives no
walk or finish time, because it does not know them. With a location, an unknown walk or ride length
still rules a ride out.

Each ride can also carry its usual wait, worth half a minute of queueing per minute. So 20 minutes for
a ride that usually takes 55 beats 5 minutes for one that usually takes 8.

**Why.** Casual visitors should get a useful answer without entering anything. The shortest queue alone
would nearly always pick a small ride that never has a queue.

**To review with the owner.** The half-minute weight, and the 60-minute limit on what we suggest to
someone with no trip, are first guesses.

**Cost.** The rankings ignore where people are, so the ride can be in the other park. The card names
the park. A trip's own suggestions do not have usual waits yet, so their order has not changed.
