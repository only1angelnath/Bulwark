# Testnet fixtures

Fill after deploying (BE-10, BE-07). Throwaway testnet only. Never commit secrets.

| Name | Type | Address / contract id | Purpose | Expected result |
|---|---|---|---|---|
| classic-single | G account | TBD | Scanner: single key | factor `single-ed25519-signer` |
| classic-multisig | G account | TBD | Scanner: weak multisig | factor `weak-multisig` |
| classic-clawback | G account | TBD | Scanner: clawback asset | factor `clawback-asset-held` |
| oz-clean-hybrid | OZ smart account | TBD | Auditor | protected |
| oz-passkey-bypass | OZ smart account | TBD | Auditor | BYP-001 |
| oz-threshold-diluted | OZ smart account | TBD | Auditor | BYP-002 |
| oz-last-admin-gone | OZ smart account | TBD | Auditor | BYP-003 |
| demo-vault | Guard Vault | TBD | Demo flow | CanaryOk -> Hybrid |
| demo-vault-no-canary | Guard Vault | TBD | Demo: tightening rejected | `NoCanary` |
