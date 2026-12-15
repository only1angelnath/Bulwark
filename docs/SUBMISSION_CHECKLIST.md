# Submission checklist

Requirements (from the rules): public repo, something running on Stellar testnet/mainnet with contract IDs or tx hashes, clear run instructions. Demo video optional.

- [ ] Public repo (GitHub/GitLab/Bitbucket) with full source
- [ ] README: what it does, who it is for, how to run, honest status table
- [ ] One command starts the demo (`npm run demo`), tested from a clean clone on a fresh machine
- [ ] Contract IDs and real tx hashes in README (canary tx, hybrid-signed tx, a rejected-removal attempt)
- [ ] `.env.example` has no secrets; no seeds/keys anywhere in git history (`git log -p` search)
- [ ] Mocked/unfinished pieces labelled in README and UI
- [ ] `NOTICE.md` attribution accurate; no unlicensed code copied
- [ ] `cargo test` and `npm test` pass; contract property tests included
- [ ] docs/COSTS.md filled with measured numbers
- [ ] Demo video linked (optional)
- [ ] DoraHacks BUIDL submitted before the deadline; repo state at the deadline is what is judged
- [ ] Payee decided; ID, Stellar address and tax form ready (W-9 or W-8BEN)
- [ ] Both team members confirmed eligible

Judging reminders: Working product 30, Innovation 25, Market fit 25, Code quality 20. Claims judges cannot confirm count as not done. Do not hide or game anything: hidden or misleading content and fake on-chain evidence disqualify.
