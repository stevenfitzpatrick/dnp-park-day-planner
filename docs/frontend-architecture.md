# Web frontend architecture

The React Router application uses explicit routes, feature ownership, and shared UI primitives.
Keep the existing router, UI SDK, live stores, planner engine and trip schemas.

```text
apps/web/src/
  app/
    app.tsx
    routes.tsx
    providers.tsx
    layout/
      app-shell.tsx
      header.tsx
      navigation.tsx
      scene/
    state/
  routes/
    now/
    today/
    rides/
    trip/
    welcome/
    sign-in/
    about/
    playground/
  features/
    auth/
    day-plan/
    dining/
    entertainment/
    recommendations/
    resort/
    rides/
    seasons/
    trips/
    weather/
  services/
    themeparks/
      catalog/
    live-store.ts
    storage.ts
    theme.ts
  shared/
    components/ui/
    hooks/
    utils/
    styles/
      index.css
      tokens.css
      base.css
  assets/
  test/
  main.tsx
```

- **App:** bootstrap, route registration, providers, layout and global preferences. Preserve initial
  Zod configuration, route preloading, service-worker setup, and the same provider nesting.
- **Routes:** compose feature components; put components specific to only one route next to its page.
- **Features:** own a domain's reusable components, hooks, utilities, data and state. Only create
  subfolders when needed. For example, `features/rides/components/ride-lists.tsx` is separate from
  `features/rides/utils/ride-filters.ts` and its colocated test.
- **Services:** parsing, shared live feeds, and storage integration. Keep the resort catalog here
  because several features and parsers use the same IDs and facts. Keep parsers pure of UI;
  type-only dependencies on other service result shapes are fine.
- **Shared:** domain-neutral controls, rendering helpers, formatting and global CSS. Use semantic
  tokens from `tokens.css`. Stylesheets are imported in a defined order by `styles/index.css`;
  keep scene, motion, interface and base rules separate without changing the cascade.

## Code conventions

Use kebab-case files and directories, PascalCase component exports and named exports. Name a
single-primary-hook file `use-something.ts`, and the corresponding function `useSomething`.
A domain store can expose both a store and hooks from the same file. Place unit and component
tests beside their module with the same basename and `.test.ts(x)`; integration tests live in
`app/` or the existing browser test suite. Use `@/` to reference the source root across domains
and use relative paths inside a feature. Avoid wildcard barrels and cross-feature route imports.

Top-level dependencies should generally flow from app composition/routes to features and then
services/shared. Features may consume other features' concrete domain modules; avoid cycles and
use explicit named exports. Do not move business rules into presentation components; the
deterministic engine and shared trip schemas remain in their workspace packages.

## Shared controls

The only UI SDK imports live under `shared/components/ui/`. Group cohesive component families
rather than abstracting each JSX element: button, field, select, toggle, dialog, disclosure,
notices, and date/number/time controls. The latter plus search remain loaded only when needed.
Use a consistent variant API, retain accessible labels and focus behavior, and use the existing
Playground to inspect common controls. Prefer composition to building a new wrapper for every
call site; use the existing semantic colors and shared card/row classes.

This is a structural refactor, not a visual or behavioral redesign. Preserve offline operation,
the live feed singleton, trip syncing, route URLs, lazy chunks, accessibility and stored data keys.
Run `pnpm check` and `pnpm test:e2e` before merging structural changes.
