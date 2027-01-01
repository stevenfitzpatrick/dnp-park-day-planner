# Product brief

Condensed from the original handover, with private trip details removed.

## What the family can do

- **Set up:** add a trip from the Trip screen by answering a few skippable questions, then read it
  there like a booking, with one pencil to change it. A trip of one date is a day trip, which is
  never asked about a hotel but is asked which park, or both, it is for. Everything else works
  without a trip.
- **Decide:** pick an area, tap for an answer, and see the walk, wait, finish time, spare time
  before the next booking, and how old the data is.
- **See the day:** both parks' hours, closures of rides and restaurants, show times and a countdown
  to every booking.
- **Find their way:** see their position on a park map with rides, food and shows.
- **Choose food:** reach each restaurant's menu.
- **Adapt:** Done, Skip, Show another, Take a break. Completed activities and bookings survive.
- **Personalise:** heights, favourites, things to avoid, longest queue. The party stays together.

The app never buys tickets, changes reservations or signs in to a Disney account.

## The worked example

All values are synthetic. At **11:15** the family is in Fantasyland, tired. Rain is expected at
11:35. Lunch is at 12:15, they want to arrive 10 minutes early, and they will queue for up to 30.

| Activity           | Walk | Queue | Duration | Walk to lunch |          |
| ------------------ | ---: | ----: | -------: | ------------: | -------- |
| It's a Small World |    3 |    10 |       12 |            12 | Indoors  |
| Dumbo              |    4 |    10 |        3 |            10 | Outdoors |
| Peter Pan's Flight |    4 |    40 |        4 |            10 | Indoors  |

11:15 + 3 + 10 + 12 = 11:40. Plus 12 minutes' walk is 11:52, which is 23 minutes before lunch and
**13 minutes of spare time** beyond the 10-minute buffer.

| Change                     | Result                                                   |
| -------------------------- | -------------------------------------------------------- |
| Small World closes         | Excluded. Dumbo still works if outdoor rides are allowed |
| Lunch moves to 11:45       | Neither ride fits. Head to lunch                         |
| Small World wait is 31     | Excluded by the queue limit                              |
| Peter Pan is a favourite   | Still over the queue limit                               |
| Wait feed fails            | Waits are unknown. No precise promises                   |
| A needed height is missing | Ask for it, or offer a confirmed alternative             |

### Added after review

- **The queue limit gets its own test.** Above, every over-limit queue also misses lunch, so those
  cases would pass without a limit. Dumbo at 31 minutes reaches lunch in time and isolates it.
- **Fantasyland to lunch is 10 minutes**, so "head to lunch" can give a real arrival time.
- **Outdoor rides ending within 15 minutes of forecast rain** are marked down.
- **The exact boundary** is a 23-minute Small World wait. 23 fits, 24 does not.
