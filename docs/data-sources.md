# Data sources

What we know, and how we know it. Checked by calling the services on 29 December 2026.

| Need                     | Source                                             | Finding                                                                                                                                                                  |
| ------------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Waits, closures          | [ThemeParks.wiki](https://www.themeparks.wiki/api) | Both parks. 42 of 49 attractions had a wait                                                                                                                              |
| Show times               | ThemeParks.wiki                                    | 33 of 40 shows had times that day. Later days need one request per show                                                                                                  |
| Park hours               | ThemeParks.wiki                                    | Hours and early access, about two months ahead through the month addresses                                                                                               |
| Restaurant hours         | ThemeParks.wiki                                    | Today from the live feed. Later days need one request each. Missing means unknown, not closed                                                                            |
| Positions                | ThemeParks.wiki                                    | All attractions and restaurants, 21 of 50 shows                                                                                                                          |
| Backup waits             | [Queue-Times](https://queue-times.com/pages/api)   | Lists both parks. Must show "Powered by Queue-Times.com" with a link                                                                                                     |
| Weather                  | [Open-Meteo](https://open-meteo.com/en/docs)       | Live in the header and the castle picture, fetched by each visitor's browser. **Not seen working from our cloud sessions**, whose shared address is over the daily limit |
| Map                      | OpenStreetMap data, our own map file               | Standard OSM tiles [may not be saved for offline use](https://operations.osmfoundation.org/policies/tiles/). Licence and attribution still to check                      |
| Menus                    | Curated by hand from official PDFs                 | See [the facts file](disneyland-paris-facts.md#restaurant-menus-and-prices). No feed exists                                                                              |
| Ride closing times       | ThemeParks.wiki                                    | Listed for each ride, a month ahead, one request per ride                                                                                                                |
| Heights, ride type       | Curated by hand                                    | See [the facts file](disneyland-paris-facts.md#height-limits)                                                                                                            |
| Durations, walking times | None found                                         | Curate by hand from official pages and record where each came from                                                                                                       |

## Queue times

The Rides screen reads the resort's live feed from each visitor's browser, every 5 minutes while the
page is showing and the parks are open. Checked against the feed on 29 December 2026.

- We show the ordinary (standby) wait, and the single rider wait where a ride has that queue. An empty
  single rider wait on an open ride shows as unknown. The paid return time is Premier Access, and we
  show its price and the next slot while the ride is open.
- `FINISHED` does not mean finished for the day. On 30 December 2026 Frozen Ever After sold out and
  came back 27 times between 09:00 and 22:00. So we say "none on sale now". The next slot can also be
  hours away or jump about, because it is whatever is left.
- Premier Access prices were the same all day, every day, from 26 to 30 December 2026. We still read them
  from the feed, because they may change with the season.
- Closing times need one request per ride, so each is fetched only as its row comes near the screen,
  then every 30 minutes. The whole list is on the page, so fetching them all at once would be wasteful. The feed allows 300 requests a minute from one address.
- The refresh icon asks again at once, unless the last answer is under a minute old. The
  [terms](https://www.themeparks.wiki/terms) say asking more than every 5 minutes is pointless,
  because quicker requests get a cached answer, so nothing automatic asks more often than that.
- `apps/web/src/services/themeparks/catalog/ride-feed.ts` matches our ride ids to the feed's. Favourites are saved under the
  feed's ids. One the feed leaves out shows as "Status unknown", never as closed.
- Ten playgrounds and walk-throughs, and the shooting gallery, are left out by hand. Most report a
  wait of 0 and would fill the top of a shortest-first list.
- `CLOSED` says nothing about why or for how long. Most rides report it after closing time, and
  Crush's Coaster had since September. So we say "Closed", not "Closed today".
- Rides that are down, closed or of unknown status sit in their own sections below the queues.
- Waits older than 20 minutes are hidden. So is the whole list if rides are reported open but none
  has changed for an hour, because the feed has probably stuck.

## Overnight, while the parks are closed

Live checks stop from 30 minutes after the last park closes until 30 minutes before the first opening,
counting Extra Magic Time as open. The margins are our own choice. On 29 December 2026 the parks
closed at 22:00 and the last ride changed to closed at 22:16.

- Opening the app at night still asks once, because the feed also carries that day's shows. It asks
  once more after midnight for the new day's shows, then every hour only if they are not listed yet.
- Each ride's own hours are not asked for at all, and its closing time is left out. The refresh icon always asks for the queues.
- If the park hours are unknown, or either park's are, nothing is paused.
- Mickey's PhilharMagic still said open more than an hour after closing, with no wait. So at night we
  show every ride as closed, and only a ride with a wait counts as proof that a park is still open.
- Park hours and weather carry on, because the pause depends on the first and the header shows the second.

## How busy a park is

Nobody publishes a live visitor count that we found, so the Now screen shows our own estimate from the
standby queues in the shared live feed.

- For each park we add up the waits of open rides, add up the same rides' usual waits, and compare the
  two. Comparing like with like means a popular ride closing does not make the park look quiet.
- Usual waits are the 2026 averages on Queue-Times for
  [Disneyland Park](https://queue-times.com/parks/4/stats/2026) and
  [Disney Adventure World](https://queue-times.com/parks/28/stats/2026), read on 29 December 2026 and
  typed into `apps/web/src/features/rides/data/usual-queues.ts`. They cover whole days, so early mornings and late
  evenings will tend to look quieter. Refresh them once a year.
- The result is rounded to 5%. Up to 80% of usual is "Quiet", 85 to 115% "About usual", 120 to 145%
  "Busy" and 150% or more "Very busy". These limits are our judgement. On the evening of 29 December
  2026, in the Christmas holidays, the parks came out at 145% and 120%.
- Fewer than five comparable queues gives no level, and no open rides says "Rides closed".
- The railway, riverboat and street vehicles are left out, because their waits follow a timetable.
  Mickey's PhilharMagic is left out because it had no 2026 average.
- A "big ride" is one we class as a thrill ride, or one whose usual queue is 40 minutes or more.

## Which closed rides Park vibes shows

- The feed's `DOWN` means a ride has stopped for now. It always shows.
- A `CLOSED` ride seems to keep the `lastUpdated` of the moment it closed. On 31 December 2026 Crush's
  Coaster still said 6 September. So up to seven days counts as a surprise and always shows, and longer
  counts as long-term. Seven days is our judgement.
- A long-term closure or refurbishment only shows for a big ride, by the rule above. The owner asked for
  this on 31 December 2026: small rides and railway stations that are shut for months are not news.
- For a recent closure we ask the feed for the ride's own hours. One that has finished for the day, or
  has not started yet, is left out. While we are still asking, it is left out too. If the hours can't be
  read, it shows, because the ride is closed either way.
- Each park shows at most five, today's first and then the rides with the longest usual queues, and says
  how many more there are.

## What's next

The Now screen always suggests one thing, with or without a trip, from the same live queues, park hours,
show times, restaurant hours and weather as the other screens.
[Decision 8](decisions/0008-always-one-suggestion.md) explains how it chooses.

- Only rides with a usual wait are candidates, so the railway, riverboat, street vehicles and Mickey's
  PhilharMagic are never suggested.
- Only parks open now by their published hours count. While they are closed it names a first ride for the
  next opening, leaving out refurbishments and rides shut for more than seven days.
- With park hours but no live queues, it names a ride that is usually quick and says to check the sign.
  With neither, it says there is no suggestion.
- The current weather says whether it is wet now, not when it will stop. We assume rain lasts an hour.
- Nobody publishes how busy restaurants are, so we never say. The price is the cheapest adult meal in
  the menu we typed in.
- We have no real walking times, so none are shown.

## Weather for each trip day

The Trip screen lists every day of the visitor's own trip.

- The forecast is Open-Meteo's daily one, up to
  [16 days including today](https://open-meteo.com/en/docs), refreshed every hour and kept for 12.
  We always ask for all 16 days, so the request never gives away the trip's dates.
- The sky shown is the worst of the day, because that is what Open-Meteo reports for a day.
- Days more than a week ahead are marked "Early". That limit is our own judgement.
- Beyond the forecast, or when it fails, we show the usual weather for the month and say so. It comes
  from the Météo-France sheet for
  [Torcy](https://object.files.data.gouv.fr/meteofrance/data/synchro_ftp/REF_STATION/FICHECLIM_77468001.pdf),
  about 10 km from the resort: average high, average low and days with at least 1 mm of rain, 1993 to
  2020. Read on 29 December 2026 and typed into `apps/web/src/features/weather/data/usual-weather.ts`. The monthly
  figures agree with the sheet's yearly averages.
- **Not seen working from our cloud sessions**, for the same daily limit as the header weather.

## Weather for the next opening

While both parks are closed, the Now screen shows the weather for the next day either park opens.
After midnight in Paris that is today. It uses the same daily forecast as the Trip screen.

- The packing tips are fixed wording in `apps/web/src/features/weather/utils/opening-weather.ts`, not a planner
  suggestion.
- "Rain is possible" covers a wet sky with under a 40% chance of rain, and a dry sky with 40% or more.
- Hats and gloves are for a high of 8° or less, a warm layer for a low of 7° or less, and sun cream
  and water for a high of 27° or more. These limits and the 40% are our own judgement.
- When the forecast fails we say so and show what is usual for the month.
- With no known opening time we show no weather.

## Next parade and show

The header reads the same live feed as the queue times, fetched once for both. Checked against the feed on 29 December 2026.

- The feed has no "parade" type. We call a show a parade when its name contains "parade" or
  "cavalcade".
- Two night shows count as fireworks, matched by `externalId`: Disney Tales of Magic
  ([fireworks, drones and projections](https://attractionsmagazine.com/disneyland-paris-drones-fireworks-projections/))
  and Disney Cascade of Lights
  ([mostly water and drones, with small fireworks](https://wdwnt.com/2026/03/full-video-disney-cascade-of-lights-disney-adventure-world-paris/)).
  So does any show with "firework" in its name. The header shows them only once the day's shows and
  parades have all started.
- Character meets and reserved viewing areas are listed as shows. Their `externalId` starts `P1M`,
  `P2M`, `P1RV` or `P2RV`, and we leave them out. This is a pattern we noticed, not a documented rule.
- The live feed only had that day's times. If it has none for today, the header says the time is
  unknown.

## Park times and show times for a day

The cards on Now and Today use the real clock and always show today in Paris, whatever the dates of
the trip. On the Trip screen, "Your days" gives each day's park hours, with buttons that open that day's
shows and restaurants once they are published. Checked against the feed on 29 and 31 December 2026.

- `/schedule` covers 31 days. `/schedule/2027/02` covers a month, and hours ran to 26 February. March
  was empty, so we say "Not published yet".
- Today's shows come from the live feed. For a later day we read each show's own schedule, one request
  per show (24 to 26), kept for up to 12 hours and asked for only when a later day is on screen.
- Shows were listed up to 30 days ahead, but some stopped sooner. An empty day means not published
  yet, never "no shows".
- Shows and restaurants both list exactly today and the 30 days after it. For a later trip day we ask for
  neither, which saves about 77 requests, and show no buttons.
- Both parks had the same hours on every day listed, so one line covers both. If they differ, each park
  is named.
- If one show's schedule fails, we name it instead of leaving it out silently.

## How long shows last

Checked on 31 December 2026. The live feed and each show's schedule both give an end time.

- 11 of 20 shows had a real one. The other 9 repeated the start time, which we read as unknown, not zero.
- The Lion King's was 30 minutes for all 28 shows ahead, and the Christmas parade's 20 for all 14. So we
  look a length up by show, not by performance.
- Show times gives the length when it is known. "Your day" and "What's next" use it to tell when a
  planned show is over, and assume 30 minutes when it isn't known.
- It is the feed's planned length, not one we have timed.

## Restaurants on the Today screen

The card groups restaurants by land, for the day shown. Checked against the feed on 30 December 2026.

- Today's hours come from `operatingHours` in the live feed the app already loads, plus one request for
  the list of restaurants. On the evening of 30 December 2026 the feed held the same hours as each
  restaurant's own schedule, for all 30 that had any that day. The next day's hours were there two
  minutes after midnight in Paris.
- If the feed has no restaurant hours for today, we read each restaurant's own schedule instead, one
  request each (51), every hour. A later day on the Trip screen always needs that. Hours are never
  copied into this repository: they change around holidays, and the feed's terms forbid a lasting copy.
- `CLOSED` in the live feed often only means outside today's hours. At 09:45, 26 restaurants said closed
  and all of them had hours for later that day. So we work out open, opening soon, later or closed from
  the hours ourselves. "Soon" is the 60 minutes the park hours use.
- A restaurant with hours on other days but none on this one counts as closed all day. This is our
  reading, not something the feed says. It matched the ice cream parlours, which only list weekends or
  holidays in January.
- 21 places, mostly snack stands, list no hours at all. They sit
  under "No hours listed" and are never called closed.
- A day past the last published one says "not published yet".
- The live feed adds two things: `REFURBISHMENT`, and a restaurant that still says closed 15 minutes or
  more after it was due to open, shown as closed with "Due to be open until". The 15 minutes is our own choice.
- The feed gives a park but no land or type. `apps/web/src/services/themeparks/catalog/restaurant-list.ts` holds both. Lands in
  Disneyland Park were checked against [Sortir à Paris](https://www.sortiraparis.com/en/what-to-do-in-paris/disneyland-paris/articles/359382-where-to-eat-at-disneyland-park-discover-the-restaurants-and-snack-stops-area-by-area).
  Plaza Gardens, Victoria's, The Ice Cream Company and Cookie Kitchen were not on that list, so we placed
  them on Main Street from their map positions. A restaurant we have not placed shows under "Elsewhere in
  Disneyland Park".
- Types come from two fan guides, [Dein DLRP](https://dein-dlrp.de/en/disneyland-paris-holiday/dining.html)
  and [DLP Tips](https://dlptips.com/dining-2/disneyland-park-restaurants/). See
  [the facts file](disneyland-paris-facts.md#restaurant-types). A place we have not typed shows under
  "Other places".
- The feed has nothing for Disney Village. Its restaurants are typed in from fan guides, with no opening
  hours, and link to the official Village page, whose address came from a web search. We have not opened
  that page, because the site refuses automated readers. See
  [the facts file](disneyland-paris-facts.md#disney-village-restaurants).
- The feed has nothing for the hotels either. Their restaurants are typed in and grouped by hotel, with no
  opening hours. See [the facts file](disneyland-paris-facts.md#hotel-restaurants).
- "Character Dining at Plaza Gardens Restaurant" is a second entry for Plaza Gardens, so we skip it.

## Links to official show pages

`apps/web/src/features/entertainment/data/show-pages.ts` maps a show's `externalId` to its page on disneylandparis.com. We found
the addresses through a web search on 29 December 2026, because the site refuses automated readers. **We
have not opened the pages.** They mix the site's English versions, since we kept each address as found.
Goofy's Imaginary Orchestra had no page, so it has no link.

## Where shows play and what they are

The feed gives a show's park but not its theatre, land or description. We typed both into
`apps/web/src/features/entertainment/data/show-facts.ts`, matched by `externalId`, with the descriptions in our own words. See
[the facts file](disneyland-paris-facts.md#where-each-show-plays-and-what-it-is) for sources and the date
checked. A show that isn't in the file names only its park, with no description.

## Sleeping, opening soon and closing soon

The Now screen reads both parks' hours from the schedule feed, every 30 minutes, and keeps the last
answer for 12 hours. Checked against the feed on 29 December 2026.

- "Soon" is our own choice: the last 60 minutes before opening or closing. Early entry also counts as
  opening soon.
- The full display needs both parks' hours and neither park fully open. If one is open, the other
  gets a short notice. A park with no hours listed for today is unknown, never sleeping.
- The feed starts at today, so after midnight last night's hours can be missing. Closing can be as
  late as 1:00 (New Year's Eve). Until 4:00 we say sleeping only if no ride reports a wait.

## Extra Magic Time

From 60 minutes before Extra Magic Time until it ends, the Now screen shows it with the rides that open
early. Checked against the feed on 29 December 2026, in the evening. **We have not yet watched the live
queues during a real Extra Magic Time.**

- The park schedule lists it as `EXTRA_HOURS`. No entry means no display.
- Nothing in the feed lists the early rides. We read each ride's own hours, about 40 requests, only while
  the display is showing. The day's answers are kept in that visitor's browser, so opening the app again
  that day asks only for rides that could not be checked. The next day's answers replace them. A change
  made after the first check shows the next day, but the live queues still decide what is open.
- A ride counts as early if its hours start before Extra Magic Time ends. That gave 13 rides for the
  next day: 5 in Disneyland Park and 8 in Disney Adventure World.
- Once it has started, the live queues decide what is open. A listed ride that is not running says so,
  and a ride reported open is shown even if it was not listed.
- Main Street Vehicles are left out. They were listed from 08:00, but they are not a queue to plan for.
- A trip whose hotel does not include Extra Magic Time gets the ordinary opening display instead.

## Places in the booking form

Every restaurant is listed once, in `apps/web/src/services/themeparks/catalog/restaurant-list.ts`. One with a `booking` can be
picked for a table booking, and its `booking.id` is saved in trips, so never change or remove an id.
A booking for a later day offers all of them, whatever today's status is. A booking for today leaves out
the ones the live feed says are closed all day or being refurbished. Unknown hours never count as closed.

`apps/web/src/services/themeparks/catalog/places.ts` lists the shows and fireworks. We typed them by hand on 29 December 2026,
and it is not a complete list. Shows change with the season.

- Restaurants: [dein-dlrp.de](https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/table-service-restaurants.html), a fan guide
- Disney Adventure World areas and shows: [Disney Parks Blog](https://disneyparksblog.com/dlp/guide-to-disney-adventure-world/)
- Extra Magic Time by hotel: [Disney Holidays FAQ](https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/partner-hotels-and-selected-hotels/)
- **Not checked against a source:** Agrabah Café as bookable, the area for The Lion King, and the
  viewing area for Disney Tales of Magic

## Wait history, looked at but not used

ThemeParks.wiki also has past waits. Checked on 31 December 2026.

- It goes back 7 days without a key and 30 with a free one, at 60 or 600 requests an hour. One request
  covers a whole park, for a day of changes or for several days of summaries.
- It can't replace the whole-year averages in `usual-queues.ts`. The week of 25 to 30 December ran about
  11% above them in the middle case, so a week's history would call a crowded week normal. It also had
  no waits for Crush's Coaster, closed since September.
- It could show how a ride's queue changes through the day. A key would have to stay on our server.

## Traps

- **An old timestamp may not mean old data.** Operating rides had `lastUpdated` 9 to 12 minutes back
  in a fresh response. It may record the last change, so judge the feed as a whole too.
- **"Closed" and "down" are different.** Down may reopen in minutes.
- Disney's own map artwork and logos are copyrighted. Do not commit them. See
  [brand and credits](brand-and-credits.md) for this and the credit each source requires.
- For allergies, always send people to the restaurant.
