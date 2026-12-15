# BRANDING

How Bulwark looks, sounds and is described. Visual tokens and components are in `DESIGN.md`; this file covers identity and words.

## Name and idea

**Bulwark**: a defensive wall. The product is the defensive layer around post-quantum signers. (Check name availability on GitHub/npm before publishing packages under it; the working scope name `@bulwark/*` is local to this repo.)

## One-liners

- **Tagline:** *Don't just add a post-quantum key. Prove it protects you.*
- **Short:** Quantum-readiness checks and a lockout-proof vault for Stellar.
- **Pitch (20s):** Stellar can now verify ML-DSA signatures. Everyone is building signers. Bulwark checks whether an account can still be bypassed, and gives you a vault that refuses to tighten until the post-quantum path has been proven on chain.

## Positioning

For holders and treasuries who want to prepare for post-quantum Stellar, Bulwark is the safety layer around ML-DSA signers. Unlike signer-only wallets and demos, it audits for bypasses and enforces a canary-before-tighten rule in the contract.

Always say alongside it: *an interim bridge until SDF's Stage 2 ships; testnet; unaudited.* Honesty is part of the brand.

## Voice

Calm, precise, plain English. Explain before you warn. Pair every risk with a next action. Never hype, never doom.

| Say | Don't say |
|---|---|
| "A quantum computer powerful enough to break Ed25519" | "Quantum apocalypse" |
| "One key controls this account." | "Your funds are at risk!!!" |
| "No bypass found." | "100% quantum safe" |
| "Canary proven on chain." | "Military-grade" |
| "Testnet, unaudited." | (omitting limits) |

Never claim "quantum-proof" or "unhackable". The accurate claims are "requires an ML-DSA signature for these actions" and "no bypass found by these rules".

## Terms we use consistently

Canary, bypass, tightening, phase, lane (classical lane, PQ lane), vault. Full list in `GLOSSARY.md`.

## Logo and marks

A shield containing a small orbit ring (nod to "Full Orbit"). One colour (`currentColor`), works at 16px. Wordmark in the display font (Fraunces), lowercase "bulwark" optional in the header. Favicon: the mark. Keep it simple; do not spend more than an hour on it.

## Colour and type

Use tokens only (`apps/web/src/styles/tokens.css`). Identity colours: ink and parchment surfaces, teal accent for "protected", indigo for post-quantum, slate for classical. Severity colours are not brand colours.

## Repo and presentation conventions

- README opens with the tagline, then what/who/status, then limits.
- Screenshots: light and dark, testnet badge visible, no real addresses of real users.
- Demo video: 3 minutes, captions on, follows `docs/DEMO_SCRIPT.md`.
- Hackathon listing: title "Bulwark: quantum-readiness for Stellar", first sentence is the tagline.
