#!/usr/bin/env bash
# Build + deploy the Guard Vault to Stellar testnet and read its state back from chain.
# Usage (from anywhere in the repo):  bash scripts/deploy-testnet.sh
# Needs: Stellar CLI 30.x, Rust + wasm32v1-none, python3. Testnet only.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

NET=testnet
DEPLOYER=bulwark-dev          # pays fees
OWNER=bulwark-owner           # becomes the vault's classical (Ed25519) signer
ALIAS=${ALIAS:-bulwark-vault-1}
TIMELOCK=${TIMELOCK:-20}      # ledgers; short on purpose for demos
OUT_JSON=${OUT_JSON:-deployments/testnet.json}   # set OUT_JSON=/tmp/x.json to avoid overwriting the main record
CTX_STR="bulwark/v1"

ensure_key () {
  if stellar keys address "$1" >/dev/null 2>&1; then echo "key $1: exists ($(stellar keys address "$1"))";
  else stellar keys generate "$1" --network "$NET" --fund >/dev/null && echo "key $1: created ($(stellar keys address "$1"))"; fi
}
ensure_key "$DEPLOYER"
ensure_key "$OWNER"

echo "== build =="
stellar contract build --package guard-vault
WASM=target/wasm32v1-none/release/guard_vault.wasm
test -f "$WASM" || { echo "wasm not found at $WASM (check output above)"; exit 1; }
ls -l "$WASM"
WASM_SHA=$(sha256sum "$WASM" | cut -d' ' -f1)

# Ed25519 public key as 32-byte hex, decoded from the G... address (no secrets involved)
PK_HEX=$(python3 - "$(stellar keys address "$OWNER")" <<'PY'
import base64, sys
raw = base64.b32decode(sys.argv[1])
assert raw[0] == 6 << 3 and len(raw) == 35, "unexpected address format"
print(raw[1:33].hex())
PY
)
CTX_HEX=$(python3 -c "import sys; print(sys.argv[1].encode().hex())" "$CTX_STR")

echo "== deploy =="
CONTRACT_ID=$(stellar contract deploy \
  --wasm "$WASM" \
  --source-account "$DEPLOYER" \
  --network "$NET" \
  --alias "$ALIAS" \
  -- \
  --classical_key "$PK_HEX" \
  --ctx "$CTX_HEX" \
  --timelock_ledgers "$TIMELOCK" | tail -n 1)
echo "contract id: $CONTRACT_ID"

inv () { stellar contract invoke --id "$CONTRACT_ID" --source-account "$DEPLOYER" --network "$NET" -- "$@"; }
echo "== read back from chain =="
echo -n "phase:  "; inv phase
echo -n "counts: "; inv counts
echo -n "config: "; inv config

mkdir -p "$(dirname "$OUT_JSON")"
cat > "$OUT_JSON" <<EOF
{
  "network": "$NET",
  "contractId": "$CONTRACT_ID",
  "alias": "$ALIAS",
  "wasmSha256": "$WASM_SHA",
  "wasmBytes": $(stat -c %s "$WASM"),
  "ownerAddress": "$(stellar keys address "$OWNER")",
  "ctx": "$CTX_STR",
  "timelockLedgers": $TIMELOCK,
  "deployedAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
echo "wrote $OUT_JSON"
echo "Explorer: https://lab.stellar.org/r/testnet/contract/$CONTRACT_ID"
