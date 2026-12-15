# apps/web (John)

Framework is your call (React + Vite suggested). Read `/docs/DESIGN.md` first: tokens are in
`src/styles/tokens.css` and are the source of truth for colour, type and spacing.

Start against the fixture API: `npm run dev:api` serves real response shapes on :8787.
Types come from `@bulwark/core`. If you need a field that is not in `types.ts`, ask the backend owner
to add it, do not invent it client-side.
