# Security and privacy

The repository is public, so assume everything committed is read by strangers and kept forever.

## Never commit

- API keys, tokens, passwords, database addresses. Real `.env` files are ignored by Git.
- Real trip details: dates, hotels, bookings, names, children's details, locations.

## What enforces it

- `.gitignore` blocks `.env` files, keys, a `/private` folder and the local database in `/.local`.
- A pre-commit hook refuses `.env` files and scans staged files for secrets.
- The same secret scan runs on GitHub for every push.
- **Owner to confirm:** GitHub Settings > Advanced Security > Secret Protection and Push protection are on.

Scanners recognise common key formats. They cannot recognise a hotel name or a birthday, so review
matters too.

## Packages

`pnpm-workspace.yaml` sets the rules, and pnpm checks the whole lockfile against them on install.

- A release must be three days old before we install it. Most malicious releases are caught sooner.
- A release is refused if it was published with weaker proof of origin than earlier ones.
- Only packages listed under `allowBuilds` may run code when they install.
- For an urgent security fix under three days old, add that exact version to
  `minimumReleaseAgeExclude`, and remove it once the release is three days old.
- Tools installed outside the lockfile, such as `@playwright/cli`, are pinned where we document them.
- `overrides` holds a safe version of a package that another package still asks for in an unsafe one.
  Remove an override once the package above it asks for a safe version itself.

## In the browser

- Everything in `apps/web` is visible to anyone, including any variable starting with `VITE_`.
  Keys live only on the server.
- Production builds carry a content security policy: our own scripts only, our own origin,
  `api.open-meteo.com` and `api.themeparks.wiki` only.
- The browser asks Open-Meteo for the weather at one fixed point by the resort. Open-Meteo sees the
  visitor's IP address, and nothing about their trip. The forecast on the Trip screen always asks for
  the same 16 days, never the trip's own dates.
- The browser asks ThemeParks.wiki for the whole resort's live feed. It too sees the visitor's IP
  address, and nothing about their trip.
- Vercel also sends headers that stop browsers guessing file types, sharing the page's address with
  other sites, or giving any page here the camera, microphone, location, payments or USB. Allow
  location in `apps/web/vercel.json` when the park map needs it.
- Data read back from storage is validated and discarded if it does not match.
- Trip details stay in the browser unless someone signs in and saves a trip to their account. Anyone
  using that browser can read them. Signing out takes saved trips off the device, and so does losing
  access. They stay when a sign-in only expires, so edits made without signal aren't lost.
- Saved trips on a device belong to one account. If someone else signs in there, the first person's
  trips are removed, or hidden until they return if they hold edits that haven't been sent.
- Favourite rides stay in the browser too. Signing in adds them to that account, and signing out or
  losing access takes them off the device. If someone else signs in there, the first person's are
  removed.
- What someone adds to their day (the place, the day and the time), and the rides they hope to do, are kept the same way: in the browser
  first, then only in their own account. Other people on a shared trip never see it.
- The live site counts visits with
  [Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy): page address, referring
  site, rough location, device and browser, with no cookies. Previews and local copies do not. Page
  addresses must therefore never contain trip details, and no custom events may carry them.
- The name and email address of someone signed in are kept in their browser too, so the app knows them
  without signal. Signing out removes them. Visitors who never sign in never call our server.

## On the server

`apps/api` runs as one Vercel function at `/api`, and answers "not ready" until its settings exist
([how to switch it on](sign-in-setup.md)). The reasons for these rules are in
[decision 4](decisions/0004-login-and-saved-trips.md).

- Every trip route goes through `canOpen` in `access.ts`. New routes and AI tools must too. Someone
  else's trip answers 404, including for the app's owner.
- Take the person from the session, never from the request.
- Every request from someone signed in counts towards their limit per minute (`request-limit.ts`). A
  plan is saved only if `planToSaveSchema` accepts it. Give any new field in a plan a limit there.
- Settings are read once by `readConfig`, which stops the server if one is missing or malformed. The
  live ones exist only in the host's settings, for production only. A local copy has its own Google
  client and secret in `.env`, and a database folder instead of a connection to Neon. The server
  refuses to start in a preview, even if a setting is shared with it by mistake.
- Changes are accepted only from the app's own address. Never trust `*.vercel.app`: anyone can host
  there.
- Deleting an account removes the person, their trips, favourites, wish lists and days, their place on shared trips and
  their invite. Copies already on their other devices stay until they sign out there.
- Log an error's name, never its message. Database errors quote the trip being saved.

## Stardust, the AI planner

- Only people signed in see Stardust or can ask it. Each has a limit of answers a day
  (`ANSWERS_PER_DAY`), and the gateway key carries a monthly budget for everyone together.
- The model gets the chat and what its tools return, and nothing else. Tools run in the browser over the
  planner and never return names people typed, labels, ages, heights or trip dates. A booking is "your
  table", with its time. Keep it that way when adding a tool, and test it in `find-answer.test.ts`.
- The server accepts only text questions and our own tools' results, and always uses its own instructions.
  Someone could forge a tool result, but only to mislead themselves.
- What someone types goes to the model as they typed it. The owner chose, on 1 January
  2027, not to have a privacy note while nobody else uses it. Add one before inviting other families.
- No tool can change, share or delete anything. A card is added to the day only when someone taps it.
- An answer with a number or a ride that the planner didn't give is replaced by the planner's own.
- The chat is kept in memory only. Reloading or signing out forgets it, and we never store it.
- Langfuse gets the model, tool names, how the answer ended, time, tokens and cost. `AnswerDetails` has no
  place for words or for who asked. Don't add one.

## If a secret leaks

Revoke it with the provider first. Deleting the commit is not enough.
