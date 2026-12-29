# 3. Start with two packages, and wrap UI SDK

**Decision.** Begin with `apps/web` and `packages/planning-engine`. Add the API, database, agent and
evaluation packages when a milestone needs them. No Turborepo, Redis, job runner or error service.

UI SDK is used for switches, toggles, number steppers and buttons through one file, because it was
first published in November 2026 and is in beta. Phones' own time pickers and menus are used as is.

**Cost.** Some code will move later. UI SDK injects a stylesheet, so our security policy has to allow
inline styles (not inline scripts).
