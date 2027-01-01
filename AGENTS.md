# Working in this repository

Read `docs/product-brief.md` for what we are building and `docs/roadmap.md` for what is next.

## Commands

- Run `pnpm install` first in every new cloud session. It also adds UI SDK's own skill, which is not
  committed because it comes with the installed version. If `ui-sdk` is not in your skill list after
  that, read `.claude/skills/ui-sdk/SKILL.md` directly.
- `pnpm check` must pass before every push. Run `pnpm test:e2e` too when screens change.
- In Claude Code cloud sessions Chromium is preinstalled:
  `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm test:e2e --trace off`.

## Browser tests

They are the slowest check, so each one must earn its place: it should fail for a bug a visitor would
notice, that a unit or component test can't catch.

- Test rules, wording and lists in Vitest. Use a browser for layout, focus, scrolling, saving, going
  offline and signing in.
- Don't test that a style has the value the stylesheet gives it, or how the scenery is drawn.
- Tests run at phone size only. Add `{ tag: "@both-sizes" }` when a desktop could break differently,
  or `{ tag: "@desktop-only" }` for something phones don't have.
- `expectAccessible` checks light and dark together. Never repeat a test for each mode or width.
- Extend a test that already opens the screen before adding another.

## Rules that matter

1. **This repository is public.** Never commit secrets, real bookings, trip dates, hotels, names,
   children's details or locations. Fixtures are synthetic. See `docs/security.md`.
2. **One planner.** Every recommendation goes through `recommend()` in `packages/planning-engine`.
   Screens, API routes and AI tools never re-implement a rule or do their own time sums.
3. **The engine is pure.** No clock, network, storage, React or model calls. Pass `now` in.
4. **Unknown is not zero.** Missing waits, routes, heights and statuses stay explicit unknowns.
5. **UTC in data, Europe/Paris on screen.** Convert only through `time.ts`.
6. **Models explain, code decides.** An AI answer may only use facts the engine returned.

## Code

- TypeScript strict. No `any`, no unchecked casts. Parse outside data with Zod at the boundary.
- Use `type`, not `interface`. Biome enforces it.
- UI SDK comes first in all UI work. Load the `ui-sdk` skill before you start, and build every control
  (button, field, picker, dropdown, dialog, popup) from its components. Look through its behaviours and
  utilities (focus, keys, announcements, sheets) before writing your own. Never use a bare `<button>`,
  `<input>`, `<select>` or `<dialog>`. If UI SDK has no part for the job, ask the owner first.
- Only `apps/web/src/shared/components/ui/` imports UI SDK. Keep related primitives together
  (buttons, fields, dialogs, toggles, selects, disclosures and notices). Import the concrete module,
  not a barrel. Date, number and search fields stay lazy; don't import them into an initial route.
- Follow the frontend layout in [docs/frontend-architecture.md](docs/frontend-architecture.md):
  route composition in `routes/`, domain code in `features/`, shared integrations in `services/`
  and domain-agnostic primitives in `shared/`. Use kebab-case filenames, PascalCase component
  exports and `use-*.ts` hooks when there is one primary hook. Colocate tests and helpers, use
  relative imports inside modules and `@/` for cross-domain imports.
- This project uses React and UI SDK, which is in beta. Read
  `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` to see what the installed version has, then the
  page for each part you use. For a custom component, read the relevant sections of `core.md` and
  `rendering.md` in the same folder, start with one small working example, and test its keys and focus
  with `@ui-sdk/core/testing`. UI SDK's own parts are already tested, so test only how we use them.
- Give every card and pop-up `p-card`, and a tappable row inside one `card-row`, so all text starts on
  the same line as the card's heading. Leave 16 px (`gap-4`) between a round picture and its text.
- Use the named colours in `apps/web/src/shared/styles/tokens.css`, never raw ones such as `bg-white`, so dark mode
  works without extra classes.
- Write each Tailwind class in its standard form where that looks the same at every text size:
  `min-h-36`, not `min-h-[9rem]`, and `z-1`, not `z-[1]`. A `px` size is the exception: standard
  sizes grow with the reader's text setting and `px` does not, so `min-h-[44px]` and `min-h-11`
  differ at 200% text. `pnpm lint` fails on a class it can safely shorten, and `pnpm format`
  rewrites it. Also fix any other Tailwind warning, such as two classes that set the same property.
- Treat React's `useEffect` as a last resort, only for syncing with something outside React that
  nothing else can handle. First try working the value out during render, an event handler, or a
  `key` that resets state.
- Do not write code comments by default. Use clear names, types and tests instead. Never use a
  comment to justify a shortcut: do it properly, or raise the trade-off with the owner.
- Pin exact dependency versions. Add a dependency or package only when something uses it.
- Changing a planning rule means a test, a new `RULE_VERSION` and, if it is a judgement call, a
  short record in `docs/decisions`.

## How the resort works

`docs/disneyland-paris-facts.md` records how meal plans, tickets, early entry and bookings are
structured. Read it before building on any of them. Whenever you look up how the resort works, add
what you learned there in the same change, in your own words, with the source and the date checked.

## Disney's brand and data credits

Read `docs/brand-and-credits.md` before work on the look, wording, images, outside data or AI.

- We are unofficial. Keep the footer notice on every screen size and the About page in place.
- No Disney logos, characters, castle likenesses, lookalike fonts, photos, maps or copied text.
- Never put Disney's content into the app's prompts, a search index or an image generator. Link to it.
  Reading a public page to research the facts file is allowed, within the limits in that document.
- Add a data source's credit in the same change that first shows its data.

## Web platform guidance

The `modern-web-guidance` skill runs a command-line tool from npm. Use the exact version
`pnpm dlx modern-web-guidance@1.0.5`, not the `@latest` its instructions show. `.mwgrc` turns off
its usage reporting to Google. The rules in this file win where the two differ.

## Accessibility

Every control has a visible or spoken label and a target of at least 44 px. Status is always words,
never colour alone. After an action replaces the content, move focus to the new heading.

## Checking your work in a browser

Use the `playwright-cli` skill (`npm install -g @playwright/cli@0.1.27`). Start `pnpm dev`, open the page
at phone and desktop size, and look at a snapshot, a screenshot and the console before calling a
screen done. A desktop should feel like a website, not a stretched phone: use the `desk:` variant.

In Claude Code cloud sessions, set `PLAYWRIGHT_MCP_EXECUTABLE_PATH=/opt/pw-browsers/chromium` and
`PLAYWRIGHT_MCP_SANDBOX=false` first. Do not turn the sandbox off anywhere else.

## Showing the owner a change

Vercel allows 100 deployments a day, so they are kept for changes going live. `apps/web/vercel.json`
deploys only `main` and branches named `preview/...`; pushing any other branch deploys nothing.

- **Owner on their Mac, or not sure:** show the branch locally, with `pnpm dev` or the web app alone on
  another port. Don't make a Vercel preview.
- **Owner says they are on their phone:** once the change is ready to look at, push it with
  `git push origin HEAD:refs/heads/preview/<topic>`. Each push uses one deployment, so push again only
  when there is something new to see. Vercel's status on that commit links to a page with a Visit
  button. Delete the `preview/` branch when the pull request merges.
- Open the pull request from the normal working branch, never from `preview/`.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`, for example
`feat(web): show live park hours` or `fix(engine): count the arrival buffer once`.

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- Scope is optional: `web`, `engine`, or another package's short name.
- Write the summary as an instruction, in lower case, with no full stop.
- Mark a breaking change with `!` before the colon and explain it in the body.

A commit hook checks the format, and GitHub checks it again on every push and pull request.

## Working with the owner

Make small commits that each do one thing. Explain significant trade-offs in plain language. Ask
before merging pull requests, deploying, or anything that costs money.
