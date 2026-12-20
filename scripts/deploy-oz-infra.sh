#!/usr/bin/env bash
# Deploys the unmodified OpenZeppelin v0.8.0 example contracts the Auditor fixtures need.
# OpenZeppelin stellar-contracts is MIT licensed (credited in NOTICE.md).
set -euo pipefail
OZ=/home/angelnath/oz-stellar
cd /home/angelnath/Bulwark
retry() { for i in 1 2 3 4 5; do "$@" && return 0; echo "retry $i: $*"; sleep 5; done; return 1; }

echo "=== push pending commits"
if retry git pull --ff-only origin main && retry git push origin main; then echo "pushed"; else echo "WARNING: push failed, continuing (push later)"; fi

OUT=deployments/testnet-oz.json
if [ -f "$OUT" ]; then echo "$OUT already exists; refusing to redeploy. Delete it only if you really want new instances."; cat "$OUT"; exit 0; fi

echo "=== OZ checkout"
git -C "$OZ" describe --tags --always

echo "=== find packages"
PKGS=$(cd "$OZ" && cargo metadata --no-deps --format-version 1 | python3 -c "
import sys, json
names = [p['name'] for p in json.load(sys.stdin)['packages'] if 'multisig' in p['name']]
print('\n'.join(sorted(names)))")
echo "$PKGS"
pick() { local n; n=$(echo "$PKGS" | grep -E "$1" | grep -Ev "$2" || true); [ "$(echo "$n" | grep -c .)" = "1" ] || { echo "expected exactly one package for /$1/, got: [$n]"; exit 1; }; echo "$n"; }
ACC=$(pick 'account' 'factory|verifier|policy')
ED=$(pick 'ed25519' '^$')
THR=$(pick 'threshold' 'weighted')
echo "account=$ACC  ed25519=$ED  threshold=$THR"

echo "=== build (several minutes on first run)"
for p in "$ACC" "$ED" "$THR"; do (cd "$OZ" && stellar contract build --package "$p" 2>&1 | grep -E "Wasm File|Wasm Hash|Exported|error|•" ); done
wasm() { echo "$OZ/target/wasm32v1-none/release/$(echo "$1" | tr '-' '_').wasm"; }
for p in "$ACC" "$ED" "$THR"; do test -f "$(wasm "$p")" || { echo "missing wasm for $p: $(wasm "$p")"; exit 1; }; done

dep() { local v=""; for i in 1 2 3 4 5; do v=$(stellar contract deploy --wasm "$1" --source-account bulwark-dev --network testnet --alias "$2" 2>/dev/null | tail -1 || true); case "$v" in C*) echo "$v"; return 0;; esac; sleep 5; done; return 1; }
echo "=== deploy ed25519 verifier"
EDID=$(dep "$(wasm "$ED")" oz-ed25519-verifier); echo "$EDID"
echo "=== deploy threshold policy"
THRID=$(dep "$(wasm "$THR")" oz-threshold-policy); echo "$THRID"
echo "=== upload account wasm"
ACCH=""; for i in 1 2 3 4 5; do ACCH=$(stellar contract upload --wasm "$(wasm "$ACC")" --source-account bulwark-dev --network testnet 2>/dev/null | tail -1 || true); [ "${#ACCH}" = 64 ] && break; ACCH=""; sleep 5; done
test -n "$ACCH" || { echo "account wasm upload failed; rerun after deleting nothing (no file written yet)"; exit 1; }
echo "$ACCH"

TAG=$(git -C "$OZ" describe --tags --always)
cat > "$OUT" << JSON_EOF
{
  "network": "testnet",
  "ozVersion": "$TAG",
  "ed25519Verifier": "$EDID",
  "simpleThresholdPolicy": "$THRID",
  "accountWasmHash": "$ACCH",
  "packages": { "account": "$ACC", "ed25519": "$ED", "threshold": "$THR" }
}
JSON_EOF
cat "$OUT"

git add "$OUT" scripts/deploy-oz-infra.sh
git commit -m "chore(BE-12): deploy OZ ed25519 verifier + threshold policy, upload account wasm (testnet)"
retry git push origin main || echo "push later: cd ~/Bulwark && git push origin main"
git log --oneline -4
