# Submission and demo


---

## Submission checklist

Requirements (from the rules): public repo, something running on Stellar testnet/mainnet with contract IDs or tx hashes, clear run instructions. Demo video optional.

- [ ] Public repo (GitHub/GitLab/Bitbucket) with full source
- [ ] README: what it does, who it is for, how to run, honest status table
- [ ] One command starts the demo (`npm run demo`), tested from a clean clone on a fresh machine
- [ ] Contract IDs and real tx hashes in README (canary tx, hybrid-signed tx, a rejected-removal attempt)
- [ ] `.env.example` has no secrets; no seeds/keys anywhere in git history (`git log -p` search)
- [ ] Mocked/unfinished pieces labelled in README and UI
- [ ] `NOTICE.md` attribution accurate; no unlicensed code copied
- [ ] `cargo test` and `npm test` pass; contract property tests included
- [ ] docs/TESTING.md filled with measured numbers
- [ ] Demo video linked (optional)
- [ ] DoraHacks BUIDL submitted before the deadline; repo state at the deadline is what is judged
- [ ] Payee decided; ID, Stellar address and tax form ready (W-9 or W-8BEN)
- [ ] Both team members confirmed eligible

Judging reminders: Working product 30, Innovation 25, Market fit 25, Code quality 20. Claims judges cannot confirm count as not done. Do not hide or game anything: hidden or misleading content and fake on-chain evidence disqualify.


---

## Demo script

Record the video on Dec 28 from a clean run. Optional for judging, but it shows the working product.

1. **Hook (15s):** "Stellar's ML-DSA verification is live. Everyone is building signers. Nobody is checking whether the account around the signer can still be bypassed."
2. **Scan (30s):** paste a G address, show the explainable score and the caveats. Click a factor to show why.
3. **Audit (45s):** open an OZ smart account that has an ML-DSA signer but also a passkey-only rule. Show the red bypass edge, open the finding, show the fix transaction. Apply it, re-audit, banner turns "No bypass found".
4. **Vault (75s):** migrate a testnet account. Add the ML-DSA signer. Record the canary and show its tx hash on Stellar Lab. Try `begin_tighten` without a canary on a second vault: contract rejects it. Start the timelock, finalize, then show a sensitive action failing with classical-only and succeeding with the hybrid proof.
5. **Close (15s):** limits, honestly: tx source still Ed25519 until Stage 2, unaudited, testnet. "A bridge now, and the checks you'll still want after Stage 2."

Fallback if the UI breaks: run the same flow with the `bulwark` CLI.
Pre-record the timelock wait or use a short `timelock_ledgers` on the demo vault.
