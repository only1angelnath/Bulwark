# CONTRIBUTING: how the two of us work

Two people, 14 days. The goal of this process is: no one is ever blocked by the other, `main` always runs, and interface changes never surprise anyone.

## Roles

| | Owns | Reviews |
|---|---|---|
| **Backend owner** | `contracts/`, `packages/*`, `scripts/`, `docs/` technical specs | Any change to `types.ts`, `docs/API.md`, contract |
| **John (frontend)** | `apps/web/`, `docs/DESIGN.md` visuals | Any change to `apps/web/` and UI copy |
| **Both** | `README.md`, `docs/PLAN.md`, `internal/DECISIONS.md`, `docs/PRD.md` | Everything touching scope |

Payee is the backend owner. Splitting the prize with John is agreed in writing (SH-10); this is separate from code ownership.

## First-time setup

```bash
git branch -m master main            # rename the initial branch
git add -A && git commit -m "docs: initial scaffold and project docs"
# create an empty PUBLIC repo on GitHub (no README), then:
git remote add origin git@github.com:<you>/bulwark.git
git push -u origin main
```

On GitHub: Settings -> Collaborators -> invite John. Settings -> Branches -> protect `main` (require PR, require CI). Create labels: `backend`, `frontend`, `shared`, `contract`, `blocked`, `P0`, `P1`, `P2`. Create issues from `docs/PLAN.md` ticket ids.

John then: `git clone`, `cp .env.example .env`, `npm install`, `npm run dev:api` in one terminal and `npm run dev:web` in another.

## The interface contract (most important rule)

The seam between backend and frontend is **`packages/core/src/types.ts` + `docs/API.md` + `packages/core/fixtures/`**.

- Frontend builds only against those. If John needs a field that is not there, open an issue labelled `shared` and tag the backend owner. Do not invent fields client-side.
- Backend changing a shape: update `types.ts`, `docs/API.md` and the fixture **in the same PR**, label it `shared`, and ping John before merging.
- The fixture API (`npm run dev:api`) keeps returning valid shapes while real handlers land, so the UI is never blocked.
- Contract interface freeze: Dec 22. After that, changes need both owners.

## Branching and PRs

- `main` is always runnable. Never push to `main` directly.
- Branch names: `feat/BE-05-hybrid-proof`, `feat/FE-03-scan-screen`, `fix/...`, `docs/...`.
- Small PRs (under about 400 lines of real change). Open early as draft if you want eyes.
- PR needs: description (what/why), linked ticket, how you tested, screenshots for UI, checklist from the template.
- Review: the **other person** reviews anything touching a shared surface; owners can self-merge purely internal changes after CI is green. Review within 4 waking hours; if blocked longer, ping in chat.
- Squash-merge with a conventional commit title: `feat(core): ...`, `fix(web): ...`, `docs: ...`, `test: ...`, `chore: ...`.
- Rebase on `main` before merging; resolve conflicts yourself, in your own files.

## Commits and history

Commit early and often. The history shows work was done during the submission period (Dec 14-29). Never commit secrets (`.gitignore` covers `.env`, `*.seed`, `*.key`); if one slips in, rotate it and tell the other person immediately (see `SECURITY.md`).

## Daily rhythm

1. **Daily sync (15 min or async text):** yesterday, today, blockers, interface changes. Post in the team chat.
2. Update `docs/PLAN.md` (one entry per day each).
3. Merge something to `main` daily.
4. Mark README status table entries only when verified on testnet.

## Definition of done

A ticket is done when: code merged to `main`, tests added and passing, docs touched if a shape or behaviour changed, README status updated if user-visible, no new secrets, and the other person can run it from `main`.

## Decisions

Anything that changes scope, security properties, or a public interface goes in `internal/DECISIONS.md` as a short ADR before or with the PR. Scope changes follow `docs/PRD.md`.

## Working with AI assistants

Both of us use Claude Code with the same context: `CLAUDE.md`, the Stellar skill and the Stellar docs MCP. Rules for AI-assisted changes: you are responsible for what you commit; run the tests; review diffs for invented APIs (look for `VERIFY`); do not paste secrets or seeds into prompts.

## Conflicts and disagreements

Technical: write both options and the tradeoff in `internal/DECISIONS.md`, pick the one that protects the working demo, move on. Time pressure: the cut order in `docs/PRD.md` decides what gives.

## Communication

One chat thread for the day-to-day, GitHub issues for tasks, PR comments for code. If something will cost more than a day, say so the same day.
