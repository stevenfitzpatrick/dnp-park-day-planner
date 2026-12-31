# Test visitors

The kinds of people we build for, all made up. Check a change against each one it could affect: does
it still give them what they came for? Everyone here also loses signal in the park, so try the change
offline too.

## Become one

1. Run `pnpm dev`. No Google keys or `.env` file are needed.
2. Open <http://localhost:5173/test-visitors> and press **Start** under the person you want.

Each start wipes that visitor and sets them up again around today's date, through the same API the app
uses. It also clears what this browser has saved at that address. To be yourself again, sign out and
sign in with Google. Your own account in the local database is left alone.

The page and its sign-in exist only in `pnpm dev`. The live app has neither, and visitors are saved
only to the local database in `.local/database`.

## Single day casual

In the park for one day. Wants to know what is open, how long the queues are and what to do next. Won't
record the day.

- **Starts with:** nothing saved, not signed in.
- **Must always work:** Now, Today and Rides answer in full with no trip and no account.
- **Must never happen:** being made to sign in, add a trip or answer a question before getting an
  answer.

## Single day planner

In the park for one day, and uses the app to plan and record it. Some make the trip beforehand. Others
start it with the first thing they do on the day.

- **Trip made beforehand:** a trip for today only, one park, two adults, lunch booked and three rides
  in the day. Rides are done or still planned depending on the time you start.
- **Starting on the day:** signed in, with nothing saved.
- **Must always work:** adding a ride, meal or show takes one tap, and the day shows bookings and
  additions together.
- **Must never happen:** questions about hotels or nights, or something they added getting lost.

## Trip planner

Makes the trip first, comes back to browse before it starts, then records everything while there.

- **Before the trip:** four days, a month away. Two adults and two children, one child's height not
  given, a Disney hotel, four bookings and three favourite rides. Nothing recorded.
- **On the trip:** the same trip on its second day. Yesterday is recorded and today is under way.
- **Must always work:** before the trip, today's parks are easy to browse and new plans go to a day of
  the trip. During it, Now follows today's bookings and past days still read well.
- **Must never happen:** browsing beforehand being recorded as something they did, or a missing height
  being treated as tall enough.

## Change or add one

Edit `apps/web/src/test-visitors/visitors.ts` and this page together. Keep every detail invented: this
repository is public.
