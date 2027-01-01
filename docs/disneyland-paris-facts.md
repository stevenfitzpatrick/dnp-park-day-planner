# How Disneyland Paris works

The resort's rules and structures that the planner has to model, in our own words. Read this before
building anything that touches meal plans, tickets, hotels or bookings, and add to it whenever you
look something up.

## Keeping this file

- **Own words only.** Record facts and structure. Never paste Disney's text, menus, images or maps.
  Read [brand and credits](brand-and-credits.md) first: it says how Disney's pages may be read.
- **Every fact has a source and a check date.** A new section starts with both.
- **Say how sure we are.** _Official_ means read on a Disney page. _Reported_ means a ticket seller or
  fan site says so. Where sources disagree, record both.
- **Dates matter.** Say which arrival dates a rule covers. Keep the old rule until it has expired.
- **Leave out prices and live data.** Prices change often, and hours and waits come from
  [the feeds](data-sources.md).
- **No trip details.** This repository is public.
- End each section with what it means for the app.

**Status on 29 December 2026.** Statements marked _official_ were read on Disney Holidays UK or on disneylandparis.com. Some were saved copies from October and November 2026.
Everything else is reported. Several disneylandparis.com pages, including early entry and character
dining, refuse automated readers, so a person has to check those.

## Meal plans

Checked 29 December 2026. Official: [plans to March 2027][off-plans-old],
[plans from April 2027][off-plans-new], [breakfast from April 2027][off-breakfast-new],
[plan overview][official-plans]. Reported: [AttractionTickets on 2027][at-2027],
[My Castle Club][castle-club], [Dein DLRP][dlrp-plans].

The arrival date decides which system applies. Official unless marked.

|                       | Arrivals up to 31 March 2027                                | Arrivals from 1 April 2027                                      |
| --------------------- | ----------------------------------------------------------- | --------------------------------------------------------------- |
| Levels                | Standard, Plus, Extra Plus, Premium                         | Essential, Extra, Signature, Royal                              |
| Who can buy           | Disney Hotel guests                                         | Disney Hotel and Villages Nature guests                         |
| Breakfast             | Part of the plan, at the guest's own hotel                  | Separate: at the hotel, in the parks or Disney Village, or none |
| Other meals per night | None (breakfast only), one (half board) or two (full board) | One or two                                                      |
| Last day              | Full board adds one lunch or dinner                         | No extra meal mentioned. Unused vouchers still work             |
| Adding it later       | By phone                                                    | By phone, up to 8 days before arrival. Never on arrival         |

### Which hotel gets which level (official)

| Hotel                                               | Half board, to March 2027 | Full board, to March 2027  | From 1 April 2027           |
| --------------------------------------------------- | ------------------------- | -------------------------- | --------------------------- |
| Santa Fe, Davy Crockett Ranch                       | Standard                  | Standard, Plus, Extra Plus | Essential, Extra, Signature |
| Cheyenne, Sequoia Lodge, Newport Bay Club, New York | Plus                      | Plus, Extra Plus           | Essential, Extra, Signature |
| Disneyland Hotel                                    | Premium                   | Premium                    | Signature, Royal            |
| Villages Nature Paris                               | None                      | None                       | Essential, Extra, Signature |

### How it is used

Official:

- A plan is a number of meal vouchers per person: meals per night times nights. Two nights with two
  meals a day is four vouchers.
- Hotel guests can use them on any day of the stay, including the last. Villages Nature guests get
  one per park day, two in all, and must use them on their park days.
- One voucher covers one person's meal. A dearer meal costs the difference, a cheaper one gives
  nothing back.
- **Plans cannot be used on 24 or 31 December.** Special meals are booked separately.
- **A plan does not reserve a table.** Tables are booked in the resort's app.
- Under-3s have no plan. They share or pay the menu price.
- Buffets include a soft drink in both systems. From April 2027 alcohol is never included, a table
  meal is at least two courses, and a quick-service meal is at least a main and a side.
- Some Deluxe and Club rooms and suites already include hotel breakfast.
- Davy Crockett Ranch gives a breakfast basket to collect instead of a buffet.

Reported:

- Vouchers are held on the MagicPass, the card that is also the room key and park ticket.
- From April 2027 breakfast in a park also needs a valid park ticket.
- From April 2027 children aged 3 to 11 pay half for lunch and dinner.

### Not settled

- Restaurant counts from April 2027. Signature is given as 30 or 31, and Royal as 34 or 35. The
  official list is in a guide we have not read.
- Whether soft drinks come with table and quick-service meals from April 2027.
- How the last-day meal works on Standard. One official page limits it to quick service.

### For the app

- Work out the system from the arrival date. Do not ask people to know it.
- Store where breakfast is (hotel, parks or Village, none, not sure), not a yes or no.
- Treat vouchers as a balance for the whole stay, not a daily allowance.
- Do not count a voucher as usable on 24 or 31 December.
- A voucher is not a booking. Never show a meal at a fixed time because a plan exists.

## Breakfast and Extra Magic Time

Checked 29 December 2026. Official: [Disney Hotels][off-hotels], [parks][off-parks],
[Villages Nature][off-villages]. Reported: [Dein DLRP on hotel breakfast][dlrp-hotel-breakfast],
[on park breakfast][dlrp-breakfast] and [on early entry][dlrp-emt],
[Mickey From The UK][mftuk-hours], [AttractionTickets][at-hotels], [Disney Dining][dining-emt].

Official:

- Extra Magic Time is an extra hour before opening, in parts of both parks, on certain days. The
  parks can differ. The schedule is published up to 3 months ahead.
- Disney Hotel guests get it, showing their MagicPass and park ticket. The Villages Nature page says
  its guests get it too, though the parks page names Disney Hotels only.

Reported:

- With a 9:30 opening it is 8:30 to 9:30. With a 9:00 opening it is 8:00 to 9:00.
- One seller says it covers every day of the stay. The official wording is only "certain days".
- Disneyland Pass Gold holders get it too.
- It was withdrawn at one park on 29 March 2026.
- Hotel breakfast buffets run from 7:00 to 11:00. This comes from one site that gives a single time
  for all hotels, so check each hotel.
- Breakfast in Disney Adventure World is served from about 8:30 to 10:30.
- Guests normally cannot reserve an ordinary hotel breakfast. Character breakfasts are booked.

### For the app

- Hotel breakfast can fit before or after Extra Magic Time. With a 9:30 opening there are 90 minutes
  between the buffet opening and early entry, less the walk or drive to the park. Afterwards there
  are 90 minutes until the buffet closes, less the way back.
- Which is better depends on when the day starts, the hotel's distance and how much the early rides
  matter. That advice must come from `recommend()`, not from a model's own time sums.
- Take early entry for each park and date from the live feed, never from this page. A missing entry is
  unknown, not a yes.
- Only some rides open early. The feed listed 13 for 30 December 2026. Take them from each ride's own
  hours, never from a fixed list.

## Tickets

Checked 29 December 2026. Source: [AttractionTickets][at-tickets].

- One-day tickets cover either one park or both parks. Two, three and four-day tickets cover both.
- Most are tied to dates. Open-dated tickets are also sold, but we have not checked their rules.
- Disney Hotel packages include both parks for every day of the stay, including arrival and departure
  days ([AttractionTickets][at-hotels]).
- Official: Villages Nature packages include both parks for two days, used on any days of the stay
  ([Villages Nature][off-villages]).

**For the app:** ask whether the ticket covers one park or both. For Disney Hotel guests on a package,
start from both and let them change it. Villages Nature guests may have fewer park days than nights.

## Table and character bookings

Checked 29 December 2026. Official: [restaurants][off-restaurants], [Villages Nature][off-villages],
[plans to March 2027][off-plans-old], [plans from April 2027][off-plans-new]. Reported:
[Dein DLRP on tables][dlrp-tables] and [on character dining][dlrp-characters].

Official:

- Most tables open 60 days before arrival, for everyone.
- Some restaurants open up to 12 months ahead, for Disney Hotel guests only. It is not guaranteed.
- Character meals open 2 months before arrival in the app, and can also be bought with a package.
- Bookings are made, changed and cancelled in the resort's app, or by phone or a hotel concierge.
- To March 2027, Extra Plus includes one character lunch or dinner and Premium includes several. From
  April 2027 only Royal includes them. Other plans can put a voucher towards one. Character
  breakfasts are never included.

Reported:

- People not staying at a Disney Hotel can book character meals only about 3 days ahead.
- Table-service and buffet restaurants take bookings. Quick-service ones are not mentioned.
- PYM Kitchen takes bookings, and booking ahead is strongly recommended (checked 31 December 2026,
  [Dein DLRP on PYM Kitchen][dlrp-pym]).
- Character meals are at Plaza Gardens (breakfast and dinner), Royal Banquet (lunch and dinner),
  Auberge de Cendrillon, Regal View, and La Table de Lumière (evening, Disneyland Hotel guests only).

**For the app:** a reminder to book fits at 60 days before arrival. The 12-month window is a bonus for
some guests and restaurants, never a promise.

## Ride names

Checked 31 December 2026. Reported: [DLP Tips][dlptips-names], [AttractionTickets][at-rides],
[Mouse Hacking][mh-rides] and [Wikipedia][wiki-park].

The resort signs some rides only in French, and the live feed copies that. We show the English name.

| Name at the resort                                 | Name in the app                 |
| -------------------------------------------------- | ------------------------------- |
| Blanche-Neige et les Sept Nains                    | Snow White and the Seven Dwarfs |
| Cars Quatre Roues Rallye                           | Cars Race Rally                 |
| Casey Jr. – le Petit Train du Cirque               | Casey Jr. Circus Train          |
| Le Carrousel de Lancelot                           | Lancelot's Carousel             |
| Le Pays des Contes de Fées                         | Storybook Land Canal Boats      |
| Les Tapis Volants – Flying Carpets Over Agrabah    | Flying Carpets Over Agrabah     |
| Les Voyages de Pinocchio                           | Pinocchio's Daring Journey      |
| Raiponce Tangled Spin                              | Tangled Spin                    |
| Ratatouille : L'Aventure Totalement Toquée de Rémy | Ratatouille: The Adventure      |

- English guides often keep the French names, so some rides have more than one English name. DLP Tips
  says "The Voyages of Pinocchio" and "Storybook Canal Boat Ride".
- Raiponce is the French name for Rapunzel. We found no guide with an English name for that ride, so
  leaving the word out is our judgement.

**For the app:** names are in `apps/web/src/services/themeparks/catalog/ride-facts.ts`, matched to the feed by id. A ride that is
not listed there keeps the feed's name. Signs at the resort may still be in French.

## Premier Access

Checked 29 December 2026. Official: [Premier Access][off-premier]. Reported:
[Sortir à Paris][sap-premier]. The table is official.

| Type     | Covers                             | Time                            |
| -------- | ---------------------------------- | ------------------------------- |
| One      | One ride, once                     | A slot given at purchase        |
| Ultimate | Each included ride once, for a day | No slot, any time while it runs |

- One is bought on the day, inside a park, and gives the next slot available. Official.
- Ultimate is bought up to 7 days before the stay or on the day, and leaves out Orbitron. Official.
- Under-3s do not need a pass when with an adult who has one. Reported.
- It shortens the queue. It does not remove it. Official.

**For the app:** One is a booking with a time window. Ultimate has no time, so it changes the expected
queue for a set of rides instead of adding a booking. How long that shorter queue is stays unknown.

### Which rides sell it

Checked 29 December 2026. Reported: [Julie Ears][je-premier] and
[Dreaming of the Magic][dotm-premier], which agree. The live feed was selling all but Crush's Coaster
that day, and that ride was closed.

- **Disneyland Park:** Autopia, Big Thunder Mountain, Buzz Lightyear Laser Blast, Indiana Jones, It's a
  Small World, Orbitron (One only), Peter Pan's Flight, Phantom Manor, Pirates of the Caribbean, Star
  Tours, Star Wars Hyperspace Mountain.
- **Disney Adventure World:** Avengers Assemble: Flight Force, Cars Road Trip, Crush's Coaster, Frozen
  Ever After, Tangled Spin, Ratatouille, Spider-Man W.E.B. Adventure, Tower of Terror.

**For the app:** the list in `apps/web/src/services/themeparks/catalog/ride-facts.ts` says which rides can sell it. The live
feed adds the price, the next slot and whether it is on sale now.

## Single rider

Checked 30 December 2026. Reported: [Sortir à Paris][sap-single], [Ayther][ayther-single] and
[DLP Tips][dlptips-single]. They and the ThemeParks.wiki feed agree on the same nine rides. We found no
official page that automated readers can open.

- **Disneyland Park:** Indiana Jones, Star Wars Hyperspace Mountain.
- **Disney Adventure World:** Avengers Assemble: Flight Force, Crush's Coaster, Frozen Ever After,
  Ratatouille, RC Racer, Spider-Man W.E.B. Adventure, Toy Soldiers Parachute Drop.
- It is free, needs no booking and is separate from Premier Access. It fills empty seats, so a group is
  split up and nobody chooses a seat.
- Height limits still apply. Under-7s must ride beside someone aged 15 or over, so it does not suit them.
- The queue can close while its ride stays open.
- Crush's Coaster has been closed since September 2026 and is not expected back before summer 2027.

**For the app:** the list is in `apps/web/src/services/themeparks/catalog/ride-facts.ts`, and the live feed adds the wait. A
ride with the queue but no wait shows the wait as unknown, because the queue may be closed.

## Parent swap (Baby Switch or Rider Switch)

Checked 30 December 2026. Official: [visiting questions][off-visiting]. Reported: [Dein DLRP][dein-swap].

- For adults with a child who can't ride. One adult rides while another stays with the child, then they
  swap, and the second does not queue again. Official.
- There is no official list of rides. The resort says to ask staff in either park. Official.
- Dein DLRP names nine: Big Thunder Mountain, Star Wars Hyperspace Mountain, Indiana Jones, Star Tours,
  Tower of Terror, Crush's Coaster, Avengers Assemble: Flight Force, RC Racer and Toy Soldiers
  Parachute Drop. It adds that any ride a child is afraid of may offer it. Reported.
- [DLP Tips][dlptips-swap] gives the same nine only as rides to ask about, not as confirmed.

**For the app:** the nine are in `apps/web/src/services/themeparks/catalog/ride-facts.ts`. They are the same as our thrill rides
today, but are recorded separately because either list can change. Always say to ask at the entrance.

## Height limits

Checked 29 December 2026. Official: the [accessibility map][off-access-map] of March 2026, for Autopia
only. Reported: [Julie Ears][je-heights], [Mouse Hacking][mh-heights] and the ThemeParks.wiki feed,
which agree on every limit below. The official ride pages refuse automated readers.

| Minimum | Rides                                                                      |
| ------- | -------------------------------------------------------------------------- |
| 81 cm   | Autopia with an adult (132 cm to drive alone), Toy Soldiers Parachute Drop |
| 102 cm  | Big Thunder Mountain, Star Tours, Tower of Terror                          |
| 107 cm  | Crush's Coaster                                                            |
| 120 cm  | Avengers Assemble: Flight Force, RC Racer, Star Wars Hyperspace Mountain   |
| 140 cm  | Indiana Jones and the Temple of Peril                                      |

- **Sources disagree once:** [DLP Guide][dlpguide-heights] gives 132 cm for Hyperspace Mountain. Its page
  is undated and leaves out newer rides, so we use 120 cm.
- Mouse Hacking lists every other ride in the app as having no limit, except Mickey's PhilharMagic,
  which it does not mention. We found no source for that one, so it stays unknown.
- Julie Ears also lists Wilderness Explorers Sky Swings at 105 cm. It is not in the live feed yet.
- Some rides without a height limit still have age advice, which we have not collected.

**For the app:** limits are in `apps/web/src/services/themeparks/catalog/ride-facts.ts`. A ride we have not checked shows its limit
as unknown, never as none. Always say that the sign at the ride decides.

## Family friendly or thrill ride

Our judgement, made 29 December 2026 with help from [Sortir à Paris][sap-heights]. The resort's own
labels were not readable.

- **Thrill:** every ride with a height limit except Autopia, a slow car ride.
- **Family friendly:** everything else. Sortir à Paris warns that a few of these are dark, spin or have
  small drops: Pirates of the Caribbean, Phantom Manor, Frozen Ever After, Ratatouille, Tangled Spin
  and Slinky Dog Zigzag Spin.

## Indoor and outdoor rides, and their lands

Checked 31 December 2026. Reported: [DLP Tips on Disneyland Park][dlptips-park] and
[on Disney Adventure World][dlptips-daw] (both last verified by them on 14 December 2026), and
[Magic Tips on rainy days][magic-rain].

- **Indoor:** Buzz Lightyear, Flight Force, Frozen Ever After, Hyperspace Mountain, It's a Small World,
  Mickey's PhilharMagic, Peter Pan's Flight, Phantom Manor, Pinocchio, Pirates of the Caribbean,
  Ratatouille, Snow White, Spider-Man, Star Tours and Tower of Terror.
- **Outdoor:** every other ride. Big Thunder Mountain is called mixed, but most of it is in the open. Tangled
  Spin has a roof and open sides.
- **Sources disagree on Crush's Coaster:** Magic Tips says fully indoors, DLP Tips says mixed. It stays unknown.
- Flying Carpets Over Agrabah and Tower of Terror are listed at World Premiere Plaza.

**For the app:** the list is in `apps/web/src/services/themeparks/catalog/ride-places.ts`. It describes the ride, not its queue, so
never promise that people stay dry.

## Ride closing times

Checked 29 December 2026 against the ThemeParks.wiki feed.

- Rides do not all close with the park. With a 22:00 close, most of Fantasyland was listed to 21:00,
  Cars Road Trip to 20:30, and the Casey Jr. Circus Train and Storybook Land Canal Boats to 17:00.
- Opening times for some rides include Extra Magic Time, so they are earlier than most guests can ride.

**For the app:** take closing times live, never from this page, and do not show the opening time as if it
were for everyone.

## Restaurant types

Checked 30 December 2026. Reported: [DLP Tips on dining styles][dlptips-types],
[Dein DLRP's restaurant table][dlrp-dining] and [its Victoria's page][dlrp-victorias].

- **Table service:** a waiter takes your order. **Buffet:** a set price, help yourself. **Quick service:**
  order, pay and collect at the counter. Character dining can be a buffet or table service.
- The guides put snack stands with quick service. We split out snack stands, food trucks, bakeries and ice
  cream, which is our own choice.
- The guides disagree on Victoria's. Dein DLRP's table says table service, but its own page describes a
  counter with cakes and drinks and no reservations, so we list it with snacks.
- The Regal View Lounge is a bar for drinks and small plates, apart from the table-service restaurant.

## Restaurant menus and prices

Checked 30 December 2026. Official: the menu PDFs on `media.disneylandparis.com`, one for each place,
for example [Walt's][menu-walts], [The Lucky Nugget Saloon][menu-nugget], [Colonel Hathi's][menu-hathi],
[Toad Hall][menu-toad] and [Café Hyperion][menu-hyperion]. Each menu's own link is in its entry in
`apps/web/src/features/dining/data/menus/`. The links came from a [fan site's restaurant pages][je-restaurants].

- **Official:** most menus are dated between March and December 2026. Older ones are Walt's, Plaza Gardens
  and La Grange (October 2025), Silver Spur (December 2025), Speciality Ice Cream (2022), and Earl of
  Sandwich, Five Guys, Starbucks and Vapiano (2024). A few in Disney Village print no date, so we use the
  file's own date.
- **Official:** children's menus are for ages 3 to 11 in the parks. In Disney Village, some stop at 10 or 11.
- **Official:** at the counters, a set menu is a main, fries or salad and a cold drink, and the children's
  menu adds a treat. Children's menus cost €10.50 at most of them, and €14 at Nordic Crowns Tavern.
- **Official:** table-service set menus leave out adults' drinks, except at The Lucky Nugget. Buffets include
  one drink. Children's menus include a drink.
- **Official:** Toad Hall, Casey's Corner, Stark Factory and Super Diner have no adult set menu. Walt's,
  Bistrot Chez Rémy, Auberge de Cendrillon and The Regal View Restaurant sell food only as set menus.
- **Official:** many menus carry Christmas dishes, which we leave out.
- We found no official menu for FAN-tastic Food Truck, WEB Food Truck, Annette's Diner or McDonald's.
- The PDFs' text comes out jumbled and pairs dishes with the wrong prices. Read the page as a picture.

**For the app:** the typed menus are in `apps/web/src/features/dining/data/menus/`, one file for each land. Check them again
when the seasons change. An estimate is per meal, with extras left out, and never a promise.

## Restaurant opening hours

Checked 30 December 2026 against the ThemeParks.wiki feed. Reported: [Disney Food Blog][dfb-plaza] on
Plaza Gardens.

- Restaurants keep their own hours. With the parks open 09:00 to 22:00, most opened between 11:00 and
  12:00, and five had closed by 17:00.
- Some places are seasonal. In January The Ice Cream Company and The Gibson Girl Ice Cream Parlour had
  hours on only some days, and Toad Hall listed none from 13 January.
- **Reported:** Plaza Gardens is closed for refurbishment until 2027.

**For the app:** take the hours live, never from this page.

## Disney Village restaurants

Checked 30 December 2026. Reported: [DLand Tables' list][dlt-village],
[Magically Different Mouse on 2026][mdm-2026] and [Julie Ears' Village guide][je-village]. Official
news from November 2025: [Disney Village projects][off-village-news].

- **Annette's Diner** has been closed for refurbishment since 5 January 2026. Its reopening was given as
  early 2027 and lately as spring 2027.
- **Rainforest Cafe** closed for good on 15 November 2026.
- **Casa Giulia** (table service) and its counter, Giulia Express, opened on 1 December 2026.
- **Vapiano** is counter service. Work inside was reported to run from late 2026 into 2027. One site says
  it closes for this, two say it stays open.
- Billy Bob's building has two buffets, Billy Bob's Buffet and La Grange, as well as the saloon bar.
- Le Comptoir is Brasserie Rosalie's takeaway counter.
- **Opening hours:** the guides give exact hours for only two places, and none of them is live.

**For the app:** the list is typed in by hand, so check it again when the Village changes. We treat
Annette's as closed until 1 March 2027, our own cautious guess, and as unknown after that.

## Hotel restaurants

Checked 30 December 2026. Reported: which places each hotel has, from [Julie Ears' restaurant
list][je-restaurants] and [Dein DLRP's table][dlrp-dining]. Official: the hotels' menu PDFs, on the same
server as the park menus.

| Hotel               | Table service                         | Buffet                              | Bar                                 | Coffee    |
| ------------------- | ------------------------------------- | ----------------------------------- | ----------------------------------- | --------- |
| Disneyland Hotel    | La Forêt Secrète, La Table de Lumière | Royal Banquet                       | Fleur de Lys Bar                    |           |
| Hotel New York      | Manhattan Restaurant                  | Downtown Restaurant                 | Bleecker Street Lounge, Skyline Bar |           |
| Newport Bay Club    | Yacht Club                            | Cape Cod                            | Captain's Quarters                  |           |
| Sequoia Lodge       |                                       | Beaver Creek Tavern, Hunter's Grill | Redwood Bar and Lounge              |           |
| Hotel Cheyenne      |                                       | Chuck Wagon Café                    | Red Garter Saloon                   | Starbucks |
| Hotel Santa Fe      |                                       | La Cantina                          | Rio Grande Bar                      | Starbucks |
| Davy Crockett Ranch |                                       | Crockett's Tavern                   | Crockett's Saloon                   |           |

- **Official:** the buffets serve dinner from 18:00, until 22:00, 22:30 or 23:00. Only Royal Banquet
  also serves lunch. Hunter's Grill prints no times.
- **Official:** most of the hotel buffets' prices do not apply on 24 and 31 December.
- **Official:** most menus are dated between March and December 2026. Yacht Club and Redwood are October
  2025. La Table de Lumière prints no date, so we use the file's own date, November 2026.
- **Reported:** La Forêt Secrète is dinner only, Wednesday to Sunday. We found no official menu for it, or
  for the two hotel Starbucks.
- We left out Les Villages Nature, which is not one of the seven Disney hotels.

**For the app:** the list is in `apps/web/src/services/themeparks/catalog/restaurant-list.ts` and shows no opening hours, because
the feed has none. The times printed on a menu are shown inside that menu.

## Seasons

Checked 31 December 2026. Official: [when to visit][off-when], [2027 look ahead][dpb-2027].

The resort runs named seasons with their own shows, food and decorations.

| Season                       | Dates                               |
| ---------------------------- | ----------------------------------- |
| Disney Halloween Festival    | 26 September to 1 November 2026     |
| Disney Enchanted Christmas   | 7 November 2026 to 6 January 2027   |
| 35 Years of Disneyland Paris | From 12 April 2027, no end date yet |

- **Official:** the first two are Disney's names for the seasons. The third is the wording Disney uses for
  the anniversary, which has not been given a season name.
- Disney had not announced Halloween or Christmas dates for 2027 on that day.
- ThemeParks.wiki does not supply seasons. Its park schedule holds only hours and Extra Magic Time, for
  about 30 days.

**For the app:** the list is typed by hand in `apps/web/src/features/seasons/data/seasons.ts`, in the order the seasons
start. It names the season in Park vibes and decorates the castle. Add each season when Disney
announces it, and the anniversary's end date. When two overlap, the one that started last is shown.

## Shows and fireworks

Checked 29 December 2026. Official: [reserved viewing area][off-viewing]. Reported:
[Julie Ears][je-shows] and [Mickey From The UK][mftuk-viewing].

- **Shows (reported):** paid Guaranteed Access exists for three shows. It is for one chosen
  performance and does not give a numbered seat. Arrive about 30 minutes before, as latecomers may
  be refused.
- **Fireworks and parade (official):** a paid reserved viewing area exists for the Disneyland Park
  night show and the parade. Arrive 30 minutes before. Entry closes 10 minutes before the start, with
  no refund. Weather can cancel either.

**For the app:** store the arrival time separately from the start time. The planner should aim for the
arrival time.

### Where each show plays and what it is

Checked 31 December 2026. Reported by [Sortir à Paris][sap-shows] and its
[Christmas][sap-christmas], [Rise of Doom][sap-doom] and [Doctor Strange][sap-strange] articles,
[Julie Ears][je-all-shows], [Pixie Dust DLP][pd-festive] (the once-a-day Christmas shows),
[Disney Tourist Blog][dtb-christmas] and [BonjourMouse][bm-shows]. Official:
[the princess cavalcade][dpb-cavalcade].

- The feed gives a show's park but not its theatre or land, and gives no description. Both are typed in.
- The princess cavalcade starts by the future Lion King land, goes to the Regal View Restaurant and
  comes back. We call that Adventure Way, which is our own shorthand.
- Reports disagree on which studio Stitch Live! uses, so we name only World Premiere Plaza.
- Several shows are seasonal: the Christmas ones end around 6 January 2027, Rise of Doom on 28 February
  2027, and The Lion King pauses from 6 January to 12 February 2027.

**For the app:** the list is in `apps/web/src/features/entertainment/data/show-facts.ts`, matched by the feed's `externalId`.
Descriptions are one short line in our own words. A show we have not typed names only its park.

[dlptips-park]: https://dlptips.com/disneyland-park-rides/
[dlptips-daw]: https://dlptips.com/walt-disney-studios-rides/
[magic-rain]: https://magic-tips.app/en/guide/disneyland-paris/disneyland-paris-rainy-day-guide
[at-2027]: https://www.attractiontickets.com/en/latest-news/paris/disneylandr-paris-tickets/disneylandr-paris-introduces-new-meal-plans-2027
[at-hotels]: https://www.attractiontickets.com/en/latest-news/paris/disneylandr-paris-tickets/five-reasons-stay-disneyland-paris-hotel-now-sale
[at-tickets]: https://www.attractiontickets.com/us/latest-news/paris/disneylandr-paris-tickets/which-disneylandr-paris-ticket-should-you-choose
[castle-club]: https://www.mycastleclub.co.uk/disneyland-paris-news/new-disneyland-paris-meal-plan-details/
[official-plans]: https://www.disneyholidays.co.uk/disneyland-paris/dining/meal-plans/
[dlrp-plans]: https://www.dein-dlrp.de/en/trip-planning/disneys-meal-plan.html
[dlrp-emt]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/services/extra-magic-time.html
[dlrp-hotel-breakfast]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/breakfast-at-disneyland/breakfast-at-the-disney-hotels.html
[dlrp-breakfast]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/breakfast-at-disneyland.html
[dlptips-types]: https://dlptips.com/disneyland-paris-dining-table-vs-buffet-vs-quick-service/
[dlrp-dining]: https://dein-dlrp.de/en/disneyland-paris-holiday/dining.html
[dlrp-victorias]: https://www.dein-dlrp.de/en/disneyland-resort-paris/disneyland-park/main-street-usa/victorias-home-style-restaurant.html
[dlrp-pym]: https://www.dein-dlrp.de/en/disneyland-resort-paris/disney-adventure-world/avengers-campus/pym-kitchen.html
[dlrp-tables]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/book-a-table.html
[dlrp-characters]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/dining/dining-with-disney-characters.html
[mftuk-hours]: https://mickeyfromthe.uk/article/disneyland-paris-opening-times-full-park-hours-guide
[mftuk-viewing]: https://mickeyfromthe.uk/reviews/disneyland-paris-reserved-viewing-area-review
[dlt-village]: https://dlandtables.com/guides/restaurants-disney-village
[mdm-2026]: https://magicallydifferentmouse.com/2026/12/25/what-happened-in-disneyland-paris-in-2026/
[je-village]: https://julieears.com/en/guides/disney-village/
[off-village-news]: https://news.disneylandparis.com/en/a-host-of-new-projects-at-disney-village-in-the-coming-months/
[dfb-plaza]: https://www.disneyfoodblog.com/2026/04/14/a-popular-disney-restaurant-is-getting-a-major-refurbishment-and-will-be-closed-until-2027/
[dining-emt]: https://www.disneydining.com/disney-extra-magic-time-cut-cj1/
[sap-premier]: https://www.sortiraparis.com/en/what-to-visit-in-paris/walks/articles/351578-disney-premier-access-at-disneyland-paris-prices-and-how-the-skip-the-line-passes-work
[bm-shows]: https://bonjourmouse.com/shows
[dpb-cavalcade]: https://disneyparksblog.com/dlp/disney-princess-cavalcade-at-disneyland-paris/
[dtb-christmas]: https://www.disneytouristblog.com/disneyland-paris-christmas/
[je-all-shows]: https://julieears.com/en/shows/
[pd-festive]: https://pixiedustdlp.com/2026/11/10/festive-surprise-shows-dlp/
[sap-christmas]: https://www.sortiraparis.com/en/news/christmas-and-holidays/articles/44467-christmas-2026-at-disneyland-paris-dates-and-program-of-disney-s-enchanted-christmas-with-world-of-frozen
[sap-doom]: https://www.sortiraparis.com/en/what-to-do-in-paris/disneyland-paris/articles/359860-disneyland-paris-doctor-doom-takes-control-of-marvel-avengers-campus-this-winter
[sap-shows]: https://www.sortiraparis.com/en/what-to-see-in-paris/shows/guides/352302-disneyland-paris-which-show-to-see-during-your-visit-the-practical-guide
[sap-strange]: https://www.sortiraparis.com/en/what-to-see-in-paris/shows/articles/320061-doctor-strange-mystic-mysteries-the-disneyland-paris-show-at-avengers-campus
[je-shows]: https://julieears.com/en/guides/disneyland-paris-guaranteed-access-shows/
[off-plans-old]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/meal-plans-and-breakfast-arrivals-up-to-31st-march-2027/
[off-plans-new]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/meal-plans-arrivals-from-1st-april-2027/
[off-breakfast-new]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/breakfast-arrivals-from-1st-april-2027/
[off-hotels]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/disney-hotels/
[off-parks]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/disneyland-paris-parks/
[off-villages]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/les-villages-nature-paris/
[off-restaurants]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/restaurants/
[off-premier]: https://www.disneyholidays.co.uk/disneyland-paris/planning-holiday/disney-premier-access/
[dlptips-names]: https://dlptips.com/disneyland-park-rides/
[at-rides]: https://www.attractiontickets.com/en/latest-news/paris/disneylandr-paris-tickets/guide-best-rides-disneyland-paris
[mh-rides]: https://www.mousehacking.com/blog/disney-adventure-world-paris-rides-and-attractions
[wiki-park]: https://en.wikipedia.org/wiki/EuroDisneyLand
[je-premier]: https://julieears.com/us/guides/disneyland-paris-premier-access/
[dotm-premier]: https://dreamingofthemagic.com/disneyland-paris-premier-access/
[sap-single]: https://www.sortiraparis.com/en/what-to-do-in-paris/disneyland-paris/guides/352144-disneyland-paris-which-rides-offer-single-rider-lines-to-bypass-the-queue
[ayther-single]: https://ayther.fr/single-rider-a-disneyland-paris-la-liste-2026/
[dlptips-single]: https://dlptips.com/single-rider-lines-at-disneyland-paris/
[off-visiting]: https://www.disneyholidays.co.uk/disneyland-paris/help/frequently-asked-questions/visiting-disneyland-paris/
[dein-swap]: https://www.dein-dlrp.de/en/disneyland-paris-holiday/services/baby-switch.html
[dlptips-swap]: https://dlptips.com/advice/rider-swap/
[je-heights]: https://julieears.com/en/guides/disneyland-paris-height-restrictions/
[mh-heights]: https://mousehacking.com/blog/disneyland-paris-height-requirements
[dlpguide-heights]: https://dlpguide.com/planning/advice/ride-restrictions/
[sap-heights]: https://www.sortiraparis.com/en/what-to-do-in-paris/disneyland-paris/articles/352720-disneyland-paris-with-kids-the-best-attractions-by-age-and-height
[off-access-map]: https://brochure.disneylandparis.com/HCP/EN/adlp/common/data/catalogue.pdf
[menu-walts]: https://media.disneylandparis.com/d4th/en-gb/images/P1MR10_walts-american-restaurant.pdf
[menu-nugget]: https://media.disneylandparis.com/d4th/en-gb/images/P1RR03_lucky-nugget-saloon.pdf
[menu-hathi]: https://media.disneylandparis.com/d4th/en-gb/images/P1AR03_colonel-hathis-pizza-outpost.pdf
[menu-toad]: https://media.disneylandparis.com/d4th/en-gb/images/P1NR07_toad-hall-restaurant.pdf
[je-restaurants]: https://julieears.com/en/restaurants/
[menu-hyperion]: https://media.disneylandparis.com/d4th/en-gb/images/P1DR01_cafe-hyperion.pdf
[je-toad]: https://julieears.com/en/restaurants/toad-hall-restaurant/
[off-when]: https://www.disneyholidays.co.uk/disneyland-paris/planning-holiday/when-to-visit
[dpb-2027]: https://disneyparksblog.com/dlp/disneyland-paris-2027-dates-and-details/
[off-viewing]: https://www.disneylandparis.com/en-usd/entertainment/reserved-viewing-area
