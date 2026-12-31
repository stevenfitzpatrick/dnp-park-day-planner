# Park Day Planner

A phone-first planner that answers one question for a family walking around Disneyland Paris:
**"Where should we go next?"** It names one activity that fits, says why, offers an alternative
and protects the next booking.

This is a personal project and an AI engineering learning exercise. It is not affiliated with or
endorsed by Disney.

**Status:** the app is live. Suggestions on the Now screen come from live queues, park hours, show times,
restaurant hours and weather. Walking times are not known yet.

## Run it

You need Node 26 and pnpm 12.

```bash
pnpm install
```

```bash
pnpm dev
```

Open http://localhost:5173. No API keys or accounts are needed, except to sign in. To switch
that on, locally or for the live app, see [docs/sign-in-setup.md](docs/sign-in-setup.md).

| Command         | What it does                                       |
| --------------- | -------------------------------------------------- |
| `pnpm check`    | Lint, secret scan, typecheck, unit tests and build |
| `pnpm test`     | Unit and component tests                           |
| `pnpm test:e2e` | Phone and desktop browser tests, production build  |
| `pnpm preview`  | Serve the last `pnpm build` locally                |
| `pnpm format`   | Fix formatting                                     |

The first browser test run needs `pnpm --filter @planner/web exec playwright install chromium`. If
you already have a Chromium, set `PLAYWRIGHT_CHROMIUM_PATH` to it instead.

## Replay the worked example

1. Open http://localhost:5173/playground, which is not in the menu, and press **Reset scenario**. It is 11:15 in Fantasyland, lunch is at 12:15
   and rain is due at 11:35. The answer is It's a Small World.
2. Change one thing, then reset before trying the next:

| Change                     | Expected answer                  |
| -------------------------- | -------------------------------- |
| Small World status: Closed | Try Dumbo                        |
| Start of lunch: 11:45      | Head to lunch now                |
| Small World wait: 31       | Try Dumbo                        |
| Wait feed working: off     | Wait times are unknown right now |

3. The **Why** section shows the sums, scores and reasons for every ride.

## What is real and what is not

|                                                            | Today                                             |
| ---------------------------------------------------------- | ------------------------------------------------- |
| Decision rules, timing sums, park time zone                | Real and tested                                   |
| Waits, walks, heights, hours, shows, bookings, restaurants | **Invented**                                      |
| Clock                                                      | Pretend. "Done" moves it forward                  |
| Storage                                                    | This browser only                                 |
| Live feeds, map, menus, login, AI                          | Not built yet. See the [roadmap](docs/roadmap.md) |

## Find your way around

- `apps/web`: the screens.
- `apps/api`: sign-in, saved trips, sharing and invitations. `pnpm dev` runs it with a local database.
- `packages/trip`: the shape of a saved trip, shared by the screens and the API.
- `packages/planning-engine`: the decision-maker. No screens, network or storage.
- [Product brief](docs/product-brief.md), [roadmap](docs/roadmap.md),
  [decisions](docs/decisions), [data sources](docs/data-sources.md),
  [test visitors](docs/test-visitors.md),
  [brand and credits](docs/brand-and-credits.md), [security](docs/security.md)
- [AGENTS.md](AGENTS.md): conventions for coding agents and people.
