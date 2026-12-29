# How Disneyland Paris works

The resort's rules and structures that the planner has to model, in our own words. Read this before
building anything that touches meal plans, tickets, hotels or bookings, and add to it whenever you
look something up.

## Keeping this file

- **Own words only.** Record facts and structure. Never paste Disney's text, menus, images or maps.
  Read [brand and credits](brand-and-credits.md) first: it limits reading Disney's pages with AI.
- **Every fact has a source and a check date.** A new section starts with both.
- **Say how sure we are.** _Official_ means read on a Disney page. _Reported_ means a ticket seller or
  fan site says so. Where sources disagree, record both.
- **Dates matter.** Say which arrival dates a rule covers. Keep the old rule until it has expired.
- **Leave out prices and live data.** Prices change often, and hours and waits come from
  [the feeds](data-sources.md).
- **No trip details.** This repository is public.
- End each section with what it means for the app.

**Status on 29 December 2026: everything below is reported, and nothing is confirmed on an official
page yet.**

## Meal plans

Checked 29 December 2026. Sources: [AttractionTickets guide][at-guide],
[AttractionTickets on 2027][at-2027], [My Castle Club][castle-club], [MagicBreaks][magicbreaks],
[Dein DLRP][dlrp-plans]. Official page to confirm against: [Disney Holidays UK][official-plans].

The arrival date decides which system applies. In both, plans are for Disney Hotel guests only.

|                       | Arrivals up to 31 March 2027                                 | Arrivals 1 April 2027 to 31 March 2028                          |
| --------------------- | ------------------------------------------------------------ | --------------------------------------------------------------- |
| Levels                | Standard, Plus, Premium, plus an Extra Plus upgrade          | Essential, Extra, Signature, Royal                              |
| Who gets which        | Set by the hotel. Extra Plus is not sold at Disneyland Hotel | Chosen by the guest, within limits set by the hotel             |
| Breakfast             | Part of the plan, at the guest's own hotel                   | Separate: at the hotel, in the parks or Disney Village, or none |
| Other meals per night | None (breakfast only), one (half board) or two (full board)  | One or two                                                      |
| Last day              | Some full board plans add one extra meal                     | No extra meal mentioned                                         |

### Which hotel gets which level

| Hotel                                               | Up to 31 March 2027 | From 1 April 2027           |
| --------------------------------------------------- | ------------------- | --------------------------- |
| Santa Fe, Davy Crockett Ranch                       | Standard            | Essential, Extra, Signature |
| Cheyenne, Sequoia Lodge, Newport Bay Club, New York | Plus                | Essential, Extra, Signature |
| Disneyland Hotel                                    | Premium             | Signature, Royal            |

### How it is used

- A plan is a number of meal vouchers per person: meals per night times nights. Two nights with two
  meals a day is four vouchers.
- Vouchers are held on the MagicPass, the card that is also the room key and park ticket.
- They are not tied to a day. They work on any day of the stay, including the last.
- Each level has a list of restaurants. From April 2027 each level includes all or nearly all of the
  level below it.
- **A plan does not reserve a table.** Table bookings are made separately.
- Up to March 2027 a voucher covers a buffet or a set menu. Choosing dearer dishes instead gives no
  money back.
- From April 2027 breakfast in a park also needs a valid park ticket.
- From April 2027 children aged 3 to 11 pay half for lunch and dinner. Under-3s need no plan.

### Not settled

- Restaurant counts from April 2027. Signature is given as 30 or 31, and Royal as 34 or 35.
- Whether a plan can be added after booking. One page says never, another says to contact the resort.
- Whether drinks are included from April 2027.
- Exactly which full board plans include the extra last-day meal.

### For the app

- Work out the system from the arrival date. Do not ask people to know it.
- Store where breakfast is (hotel, parks or Village, none, not sure), not a yes or no.
- Treat vouchers as a balance for the whole stay, not a daily allowance.
- A voucher is not a booking. Never show a meal at a fixed time because a plan exists.

## Breakfast and Extra Magic Time

Checked 29 December 2026. Sources: [Dein DLRP on hotel breakfast][dlrp-hotel-breakfast],
[on park breakfast][dlrp-breakfast] and [on early entry][dlrp-emt],
[Mickey From The UK][mftuk-hours], [AttractionTickets][at-hotels], [Disney Dining][dining-emt].

- Extra Magic Time is entry one hour before opening, at both parks. With a 9:30 opening it is 8:30 to
  9:30. With a 9:00 opening it is 8:00 to 9:00.
- It covers every day of the stay, including arrival and departure days.
- Guests of the seven Disney Hotels and Villages Nature Paris get it, and so do Disneyland Pass Gold
  holders. A park ticket is still needed.
- Only some rides open early, and the list changes by day.
- It can be cancelled. It was withdrawn at one park on 29 March 2026.
- Hotel breakfast buffets run from 7:00 to 11:00. This comes from one site that gives a single time
  for all hotels, so check each hotel.
- Davy Crockett Ranch offers a breakfast pack to collect and eat in the cabin.
- Breakfast in Disney Adventure World is served from about 8:30 to 10:30.
- Hotel guests normally cannot reserve an ordinary hotel breakfast. Character breakfasts are booked.

### For the app

- Hotel breakfast can fit before or after Extra Magic Time. With a 9:30 opening there are 90 minutes
  between the buffet opening and early entry, less the walk or drive to the park. Afterwards there
  are 90 minutes until the buffet closes, less the way back.
- Which is better depends on when the day starts, the hotel's distance and how much the early rides
  matter. That advice must come from `recommend()`, not from a model's own time sums.
- Take the actual early-entry hours from the live feed, never from this page.

## Tickets

Checked 29 December 2026. Source: [AttractionTickets][at-tickets].

- One-day tickets cover either one park or both parks. Two, three and four-day tickets cover both.
- Most are tied to dates. Open-dated tickets are also sold, but we have not checked their rules.
- Disney Hotel packages include both parks for every day of the stay, including arrival and departure
  days ([AttractionTickets][at-hotels]).

**For the app:** ask whether the ticket covers one park or both. For Disney Hotel guests on a package,
start from both and let them change it.

## Table and character bookings

Checked 29 December 2026. Sources: [Dein DLRP on tables][dlrp-tables] and
[on character dining][dlrp-characters], [AttractionTickets guide][at-guide].

| Guest                     | Ordinary table                | Character meal                |
| ------------------------- | ----------------------------- | ----------------------------- |
| Staying at a Disney Hotel | From booking, up to 12 months | From booking, up to 12 months |
| Everyone else             | Two months ahead              | About 3 days ahead            |

- Table-service and buffet restaurants take bookings. Quick-service ones are not mentioned as doing so.
- Character meals are at Plaza Gardens (breakfast and dinner), Royal Banquet (lunch and dinner),
  Auberge de Cendrillon, Regal View, and La Table de Lumière (evening, Disneyland Hotel guests only).
- Only the Royal plan includes all character meals. On other plans they can be bought as an extra.

**For the app:** the booking window depends on where the guest is staying, so a reminder to book needs
the hotel answer first.

## Premier Access

Checked 29 December 2026. Source: [Sortir à Paris][sap-premier], updated 11 September 2026.

| Type     | Covers                             | Time                            |
| -------- | ---------------------------------- | ------------------------------- |
| One      | One ride, once                     | A slot given at purchase        |
| Ultimate | Each included ride once, for a day | No slot, any time while it runs |

- One is bought on the day, after entering a park.
- Under-3s do not need a pass when with an adult who has one.
- It shortens the queue. It does not remove it.

**For the app:** One is a booking with a time window. Ultimate has no time, so it changes the expected
queue for a set of rides instead of adding a booking. How long that shorter queue is stays unknown.

## Shows and fireworks

Checked 29 December 2026. Sources: [Julie Ears][je-shows], updated 9 December 2026, and
[Mickey From The UK][mftuk-viewing].

- **Shows:** paid Guaranteed Access exists for three shows. It is for one chosen performance and does
  not give a numbered seat. Arrive about 30 minutes before, as latecomers may be refused.
- **Fireworks:** a paid reserved viewing area exists for the Disneyland Park night show. The
  confirmation gives the arrival time, and entry closes 10 minutes before the start.

**For the app:** store the arrival time separately from the start time. The planner should aim for the
arrival time.

[at-guide]: https://www.attractiontickets.com/en/our-complete-guide-disneyland-paris-meal-plans
[at-2027]: https://www.attractiontickets.com/en/latest-news/paris/disneylandr-paris-tickets/disneylandr-paris-introduces-new-meal-plans-2027
[at-hotels]: https://www.attractiontickets.com/en/latest-news/paris/disneylandr-paris-tickets/five-reasons-stay-disneyland-paris-hotel-now-sale
[at-tickets]: https://www.attractiontickets.com/us/latest-news/paris/disneylandr-paris-tickets/which-disneylandr-paris-ticket-should-you-choose
[castle-club]: https://www.mycastleclub.co.uk/disneyland-paris-news/new-disneyland-paris-meal-plan-details/
[magicbreaks]: https://bing.magicbreaks.co.uk/disneyland-paris/disney-extras/disney-meal-plans/disney-meal-plans-arrivals-from-april-2027/
[official-plans]: https://www.disneyholidays.co.uk/disneyland-paris/dining/meal-plans/
[dlrp-plans]: https://www.dein-dlrp.de/en/trip-planning/disneys-meal-plan.html
[dlrp-emt]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/services/extra-magic-time.html
[dlrp-hotel-breakfast]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/breakfast-at-disneyland/breakfast-at-the-disney-hotels.html
[dlrp-breakfast]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/breakfast-at-disneyland.html
[dlrp-tables]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/book-a-table.html
[dlrp-characters]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/dining-with-disney-characters.html
[mftuk-hours]: https://mickeyfromthe.uk/article/disneyland-paris-opening-times-full-park-hours-guide
[mftuk-viewing]: https://mickeyfromthe.uk/reviews/disneyland-paris-reserved-viewing-area-review
[dining-emt]: https://www.disneydining.com/disney-extra-magic-time-cut-cj1/
[sap-premier]: https://www.sortiraparis.com/en/what-to-visit-in-paris/walks/articles/351578-disney-premier-access-at-disneyland-paris-prices-and-how-the-skip-the-line-passes-work
[je-shows]: https://julieears.com/en/guides/disneyland-paris-guaranteed-access-shows/
