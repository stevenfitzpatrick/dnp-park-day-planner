# Roadmap

Each milestone ends in something usable. Features freeze two weeks before travelling.

## 1. Local decision demo (built)

- [x] Pure planner with the worked example as tests
- [x] Now, Today and Trip screens, and a Playground kept out of the menu, on one shared planner
- [x] Saved in the browser, with undo and reset
- [x] Public-repo safeguards and automated checks

## 2. Real trip and live data

- [x] API and database code: Google sign-in, invitations, saved trips and sharing
- [x] Sign-in switched on in the live app ([accounts and keys](sign-in-setup.md))
- [x] Next real parade and show in the header
- [x] Live queue times and ride closures on the Rides screen
- [x] Park vibes on the Now screen: how busy each park is, its shortest big-ride queue and its closed
      rides
- [x] Sleeping, opening soon and closing soon displays on the Now screen, from real park hours
- [x] Extra Magic Time display on the Now screen, with the rides open early and their queues
- [x] Premier Access, height limit, type and closing time for each ride on the Rides screen
- [x] Real park hours, show times and countdowns on the Now and Today screens, always for
      today, and for each day of the trip on the Trip screen
- [x] Real restaurant opening hours and closures by land, for today on the Today screen and for each
      day of the trip on the Trip screen
- [x] Link from each show and parade to its official page
- [x] Weather for each day of the trip, with the usual weather where no forecast reaches
- [x] "What's next" on the Now screen, with or without a trip: a ride, show, parade, fireworks, meal or
      tomorrow's first ride, from the live feeds
- [x] "Your day" on Now, Today and Trip: rides, shows and food added with one tap, beside bookings
      ([decision 9](decisions/0009-a-day-timeline.md))
- [x] A ride wish list for the trip, where missed rides move to the next day
      ([decision 11](decisions/0011-ride-wish-list.md))
- [x] "Add a trip" questions and trip editor for real dates, people, hotel, tickets and bookings, saved in
      the browser
- [x] A picture and small badge for each Disney hotel, in the hotel list and on the Trip screen
- [x] Save trips to an account, open them on any device, and combine edits made without signal
- [x] Share a trip from the Trip screen
- [x] Delete your own account from the account menu
- [ ] Invite other families, with a privacy page first
- [ ] Use arrival, leaving and breakfast answers when planning a day
- [x] Install on a phone, with an "Add to home screen" button
- [x] Opens without signal, with the saved trip and bookings. Live waits, hours and weather show as
      unknown until the signal is back
- [ ] Our own park map with current position, kept on the phone
- [ ] Link from each restaurant to its official page

## 3. AI assistant

Built as Stardust ([decision 10](decisions/0010-stardust.md)), and waiting for
[its keys](stardust-setup.md).

- [x] Test questions with expected answers, to compare models (`pnpm test:stardust`)
- [x] One tool-calling agent over the same planner, with cards built from planner facts
- [x] Plain planner answer when the model fails or says something unsupported
- [x] Private tracing without family details
- [ ] Run the test questions on real models and choose one
- [ ] Knowledge search over menus and park guides, starting with a shortlist of restaurants. Owner to
      decide the source first: Disney [bars its own content from AI tools](brand-and-credits.md)

## 4. Field readiness

- [ ] Whole-day replanning
- [ ] Tests on the family's actual phones and with poor signal
- [ ] Voice, if everything above is solid

## 5. Experiments

UI agent bridge, model comparisons, booking imports, alerts. Each needs a purpose, an off switch
and a baseline to beat.

## Open questions

- Exact trip dates (kept out of this repository) and which phones will be used.
- Are paid queue-skip return times worth entering as bookings?
- Where do ride durations and walking times come from, and who checks them?
