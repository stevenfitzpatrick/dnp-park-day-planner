# Data sources

What we know, and how we know it. Checked by calling the services on 29 December 2026.

| Need                              | Source                                             | Finding                                                                                                                                                                  |
| --------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Waits, closures                   | [ThemeParks.wiki](https://www.themeparks.wiki/api) | Both parks. 42 of 49 attractions had a wait                                                                                                                              |
| Show times                        | ThemeParks.wiki                                    | 33 of 40 shows had times that day                                                                                                                                        |
| Park hours                        | ThemeParks.wiki                                    | Hours and early access, published about two months ahead                                                                                                                 |
| Restaurant status                 | ThemeParks.wiki                                    | 31 of 52 restaurants in the live feed. Missing means unknown, not closed                                                                                                 |
| Positions                         | ThemeParks.wiki                                    | All attractions and restaurants, 21 of 50 shows                                                                                                                          |
| Backup waits                      | [Queue-Times](https://queue-times.com/pages/api)   | Lists both parks. Must show "Powered by Queue-Times.com" with a link                                                                                                     |
| Weather                           | [Open-Meteo](https://open-meteo.com/en/docs)       | Live in the header and the castle picture, fetched by each visitor's browser. **Not seen working from our cloud sessions**, whose shared address is over the daily limit |
| Map                               | OpenStreetMap data, our own map file               | Standard OSM tiles [may not be saved for offline use](https://operations.osmfoundation.org/policies/tiles/). Licence and attribution still to check                      |
| Menus                             | None found                                         | Some official PDFs exist, but no complete current set                                                                                                                    |
| Heights, durations, walking times | None found                                         | Curate by hand from official pages and record where each came from                                                                                                       |

## Next parade and show

The header reads the resort's live feed from each visitor's browser, every 15 minutes while the page
is showing. Checked against the feed on 29 December 2026.

- The feed has no "parade" type. We call a show a parade when its name contains "parade" or
  "cavalcade".
- Character meets and reserved viewing areas are listed as shows. Their `externalId` starts `P1M`,
  `P2M`, `P1RV` or `P2RV`, and we leave them out. This is a pattern we noticed, not a documented rule.
- The live feed only had that day's times. If it has none for today, the header says the time is
  unknown.

## Places in the booking form

`apps/web/src/data/places.ts` lists real places by name and area, so a booking can fill in its park.
We typed it by hand on 29 December 2026, and it is not a complete list. Shows change with the season.

- Restaurants: [dein-dlrp.de](https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/table-service-restaurants.html), a fan guide
- Disney Adventure World areas and shows: [Disney Parks Blog](https://disneyparksblog.com/dlp/guide-to-disney-adventure-world/)
- Extra Magic Time by hotel: [Disney Holidays FAQ](https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/partner-hotels-and-selected-hotels/)
- **Not checked against a source:** Agrabah Café as bookable, the area for The Lion King, and the
  viewing area for Disney Tales of Magic

## Traps

- **An old timestamp may not mean old data.** Operating rides had `lastUpdated` 9 to 12 minutes back
  in a fresh response. It may record the last change, so judge the feed as a whole too.
- **"Closed" and "down" are different.** Down may reopen in minutes.
- Disney's own map artwork and logos are copyrighted. Do not commit them. See
  [brand and credits](brand-and-credits.md) for this and the credit each source requires.
- For allergies, always send people to the restaurant.
