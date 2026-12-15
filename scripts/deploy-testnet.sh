#!/usr/bin/env bash
# Deploys guard-vault to testnet. Requires Stellar CLI 30.x and a funded identity named "bulwark".
# VERIFY flags against `stellar contract deploy --help` on CLI 30.0.1.
set -euo pipefail
stellar contract build
WASM=target/wasm32v1-none/release/guard_vault.wasm
echo "Wasm: $WASM"
# stellar keys generate bulwark --network testnet --fund   # first time only
# stellar contract deploy --wasm "$WASM" --source-account bulwark --network testnet -- \
#   --classical_key <HEX32> --ctx <HEX of "bulwark/v1"> --timelock_ledgers 20
echo "TODO: fill deploy command, record wasm hash + contract id in README and .env"
