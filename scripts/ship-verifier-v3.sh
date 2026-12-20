#!/usr/bin/env bash
set -euo pipefail
cd /home/angelnath/Bulwark

retry() { for i in 1 2 3 4 5; do "$@" && return 0; echo "retry $i: $*"; sleep 5; done; return 1; }

echo "=== network check"
for h in github.com soroban-testnet.stellar.org friendbot.stellar.org; do
  if getent hosts "$h" >/dev/null; then echo "dns ok:   $h"; else echo "DNS FAIL: $h"; fi
done

echo "=== fix smoke script: CLI needs JSON-quoted hex"
sed -i 's/"--hash", hex(h), "--key_data", hex(kd), "--sig_data", hex(sd)/"--hash", JSON.stringify(hex(h)), "--key_data", JSON.stringify(hex(kd)), "--sig_data", JSON.stringify(hex(sd))/' scripts/verifier-smoke.ts
grep -q 'JSON.stringify(hex(sd))' scripts/verifier-smoke.ts || { echo "smoke script patch did not apply"; exit 1; }

W=/home/angelnath/Bulwark/target/wasm32v1-none/release/mldsa_verifier.wasm
WH=$(sha256sum "$W" | cut -d' ' -f1)
echo "wasm sha256: $WH"

if grep -q "$WH" deployments/testnet-verifier.json 2>/dev/null; then
  echo "=== v3 already recorded, skipping deploy"
else
  echo "=== DEPLOY v3"
  VID=""
  for i in 1 2 3 4 5; do
    VID=$(stellar contract deploy --wasm "$W" --source-account bulwark-dev --network testnet --alias "mldsa-verifier-v3-$i" 2>/dev/null | tail -1 || true)
    case "$VID" in C*) break;; esac
    VID=""; echo "deploy retry $i"; sleep 5
  done
  test -n "$VID" || { echo "deploy failed (network?). Nothing recorded. Rerun this script."; exit 1; }
  echo "verifier v3: $VID"
  cat > deployments/testnet-verifier.json << JSON_EOF
{
  "network": "testnet",
  "mldsa65Verifier": "$VID",
  "wasmSha256": "$WH",
  "ctx": "bulwark/v1",
  "sigDataFormat": "raw Bytes: ML-DSA-65 public key (1952) || signature (3309)",
  "superseded": [
    "CDLYR6K2GF2H3I7T736HCCO2ZTXTNYB6FTZ6EG7IMKQ7V3RWKIKUKIAP",
    "CBPQPAYFOUX5OIPY2DZRMWBLUZAPHDJIRUFL2MBKMR745VOWKNMBEFMO"
  ]
}
JSON_EOF
fi

echo "=== SMOKE (on-chain simulation, no fees)"
npx tsx scripts/verifier-smoke.ts

echo "=== commit"
git add deployments/testnet-verifier.json scripts/verifier-smoke.ts scripts/ship-verifier-v3.sh
git commit -m "chore(BE-11): verifier v3 deployed; on-chain smoke test passes"

echo "=== push"
if retry git pull --ff-only origin main && retry git push origin main; then
  echo "pushed"
else
  echo "GitHub unreachable: work is committed locally. When DNS is back run: cd ~/Bulwark && git pull --ff-only origin main && git push origin main"
fi
git status -sb | head -3
git log --oneline -3
