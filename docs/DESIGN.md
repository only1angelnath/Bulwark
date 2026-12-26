# Design system, branding and voice

Owner: John (frontend). Identity, voice and naming are in section 12 below. Tokens live in `apps/web/src/styles/tokens.css` and win over this document if they ever disagree. Update both together.

## 1. Product feel

Bulwark deals with fear (quantum, lost funds) and irreversible actions (moving money, removing signers). The interface should feel like a calm instrument panel at a bank vault, not a crypto casino and not a doom dashboard.

- **Calm, precise, honest.** Plain English first, hex second. Never alarmist; always say what is known and what is not.
- **Explainable.** Every score, badge and warning can answer "why?" in one click.
- **Slow down the dangerous moments.** Irreversible steps get friction (review, typed confirmation). Routine steps stay one click.
- **Mocked or unfinished things are labelled as such in the UI**, same as the README. Judges treat unconfirmable claims as not done.

## 2. Colour

Roles, not decoration. Values are in `tokens.css` (light + dark).

| Role | Token | Meaning (use ONLY for this) |
|---|---|---|
| Accent | `--accent` | Protected state, primary action |
| Post-quantum | `--pq` | Anything ML-DSA: keys, signatures, the PQ lane |
| Classical | `--classical` | Anything Ed25519 / passkey |
| Severity | `--sev-info/low/moderate/high/critical` (+ `-bg`) | Risk bands and audit findings |
| Surfaces | `--bg`, `--surface`, `--surface-2`, `--border` | Page, card, inset, hairlines |
| Ink | `--ink`, `--ink-2`, `--ink-3` | Primary, secondary, tertiary text |

Rules:
- **Never colour alone.** Severity always has a label and an icon shape (circle-i, triangle, octagon). Classical vs PQ always has a text tag ("Ed25519", "ML-DSA-65").
- Text on severity backgrounds uses the matching `--sev-*` text colour; target contrast 4.5:1 for body text, 3:1 for large text and UI borders. Check both themes.
- `--pq` and `--classical` appear as paired lanes in signer lists and the phase tracker so the eye learns "two lanes, both must pass".
- Red (`--sev-critical`) is reserved for bypass edges and lockout risk. Do not use it for ordinary errors.

## 3. Typography

| Use | Token | Notes |
|---|---|---|
| Display / score numerals | `--font-display` (Fraunces) | Headings, the big risk score only |
| UI + body | `--font-body` (Inter) | 15px base, line-height 1.5 |
| Addresses, hashes, XDR | `--font-mono` (JetBrains Mono) | Always mono, always copyable |

Scale (px): 12 / 13 / 15 / 18 / 22 / 28 / 40 / 64 (score). Weights 400, 500, 600 only.
Addresses: show first 6 + last 6 with an ellipsis, full value on hover/focus and in the copy action. Use tabular numerals for balances and ledger numbers.
Fonts load from Google Fonts with real fallback stacks (already in tokens).

## 4. Layout and spacing

- 4px base (`--s-1`..`--s-8`). Content max width 1120px, 12-column grid on desktop, single column under 720px. Design mobile first; John should check at 390px.
- Cards: `--surface`, 1px `--border`, `--r-md`, `--shadow-1`. Nested insets use `--surface-2`.
- Wide content (XDR, rule tables) scrolls inside its own `overflow-x: auto` container. The page never scrolls sideways.

## 5. Core components

**Risk score dial.** Large numeral (display font) with the band label and a thin arc. Below it, "What this score does not cover" as an always-visible caveats list (from `ScanResult.caveats`). No score without caveats.

**Factor row.** Severity icon + title + points chip. Expands to `why`, `evidence` (mono), and `fix`. Sorted by points descending.

**Signer chip.** `[Ed25519]` in `--classical` or `[ML-DSA-65]` in `--pq`, short id in mono, added-ledger on hover.

**Rule graph (Auditor).** Nodes are context rules, edges are authorization paths. Safe path = `--accent` solid line. **Bypass path = `--sev-critical`, dashed, labelled "no ML-DSA required".** Clicking a bypass opens the finding with an "Apply fix" button that shows the unsigned transaction before anything is signed. A green banner "No bypass found" appears only when `AuditResult.protected` is true.

**Phase tracker (Vault).** Horizontal stepper: Legacy → PQ added → Canary proven → Hybrid → Strict → PQ only. Each step shows two lanes (classical, PQ). The current step is filled; completed steps show a check; locked steps explain what unlocks them. The canary step is visually distinct (a small "proof" badge) because it is the project's key safety idea. A timelock shows a countdown in ledgers and approximate time.

**Migration wizard.** One step per screen, matching `MigrationPlan.steps`. Each step states: what happens, who signs (wallet / vault classical / vault ML-DSA), estimated fee, and whether it is irreversible. Irreversible steps require the user to type the vault's short id to confirm.

**Seed backup screen.** Shown before the vault is funded. The seed is generated and encrypted client-side and never sent to the API. Require the user to confirm they saved it (checkbox plus re-entering 3 random words or characters). Make the "lost seed means locked PQ lane" consequence explicit.

**Cost panel.** Table of per-signer CPU instructions, stored bytes and add-signer cost (numbers come from our measured `internal/TESTING.md`, not guesses). Label the source and the network.

**Toasts / banners.** Info, success, warning, error. Errors from the API arrive as `{ error: { code, message } }`; show `message`, keep `code` in a "details" disclosure.

## 6. States (every view must have all of these)

Loading (skeleton shaped like the final content), empty (what to do next), error (what failed, retry), success, and **partial** (some assets could not be scanned). Network is always visible in the header (Testnet badge); the app defaults to testnet and shows a persistent warning when pointed at mainnet.

## 7. Copy voice

Plain, direct, no hype. Say "quantum computer powerful enough to break Ed25519", not "quantum apocalypse". Prefer "Your account can be controlled with one key" over jargon. Always pair a risk with the next action.

Do: "Remove the old signer only after the canary has landed."
Don't: "Your funds are at risk!!!"

## 8. Motion

Use sparingly: 120/200/360ms with `--ease`. Animate state changes (phase advancing, finding expanding) and nothing decorative. Respect `prefers-reduced-motion` (tokens already zero the durations).

## 9. Accessibility floor

Semantic HTML, visible focus rings (2px `--accent`, offset 2px), keyboard reachability for the rule graph (provide a list view alternative), labelled form controls, alt text/aria-label for icons, 44px minimum touch targets, and the whole app usable in light and dark.

## 10. Wallet and signing UX

Use Stellar Wallets Kit for connect. Before any signature request, show a human-readable summary of what will be signed. For the ML-DSA lane, signing happens in the browser with `@noble/post-quantum`; show a clear "signing with your post-quantum key" state, since it may take noticeable time. Never ask for or display a seed outside the backup screen.

## 11. Assets

Logo: a simple shield-and-orbit mark (SVG, `currentColor`). Favicon: one emoji or the mark. No stock imagery. Diagrams inline SVG using tokens.


---

## 12. Identity, branding and voice

How Bulwark looks, sounds and is described. Visual tokens and components are in sections 1-11 above; this section covers identity and words.

### Name and idea

**Bulwark**: a defensive wall. The product is the defensive layer around post-quantum signers. (Check name availability on GitHub/npm before publishing packages under it; the working scope name `@bulwark/*` is local to this repo.)

### One-liners

- **Tagline:** *Don't just add a post-quantum key. Prove it protects you.*
- **Short:** Quantum-readiness checks and a vault with on-chain lockout checks for Stellar.
- **Pitch (20s):** Stellar can now verify ML-DSA signatures. Everyone is building signers. Bulwark checks whether an account can still be bypassed, and gives you a vault that refuses to tighten until the post-quantum path has been proven on chain.

### Positioning

For holders and treasuries who want to prepare for post-quantum Stellar, Bulwark is the safety layer around ML-DSA signers. Unlike signer-only wallets and demos, it audits for bypasses and enforces a canary-before-tighten rule in the contract.

Always say alongside it: *an interim bridge until SDF's Stage 2 ships; testnet; unaudited.* Honesty is part of the brand.

### Voice

Calm, precise, plain English. Explain before you warn. Pair every risk with a next action. Never hype, never doom.

| Say | Don't say |
|---|---|
| "A quantum computer powerful enough to break Ed25519" | "Quantum apocalypse" |
| "One key controls this account." | "Your funds are at risk!!!" |
| "No bypass found." | "100% quantum safe" |
| "Canary proven on chain." | "Military-grade" |
| "Testnet, unaudited." | (omitting limits) |

Never claim "quantum-proof" or "unhackable". The accurate claims are "requires an ML-DSA signature for these actions" and "no bypass found by these rules".

### Terms we use consistently

Canary, bypass, tightening, phase, lane (classical lane, PQ lane), vault. Full list in `docs/ARCHITECTURE.md`.

### Logo and marks

A shield containing a small orbit ring (nod to "Full Orbit"). One colour (`currentColor`), works at 16px. Wordmark in the display font (Fraunces), lowercase "bulwark" optional in the header. Favicon: the mark. Keep it simple; do not spend more than an hour on it.

### Colour and type

Use tokens only (`apps/web/src/styles/tokens.css`). Identity colours: ink and parchment surfaces, teal accent for "protected", indigo for post-quantum, slate for classical. Severity colours are not brand colours.

### Repo and presentation conventions

- README opens with the tagline, then what/who/status, then limits.
- Screenshots: light and dark, testnet badge visible, no real addresses of real users.
- Demo video: 3 minutes, captions on, follows `internal/SUBMISSION.md`.
- Hackathon listing: title "Bulwark: quantum-readiness for Stellar", first sentence is the tagline.
