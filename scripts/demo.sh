#!/usr/bin/env bash
# One command: API on :8787 and the web app, against testnet. Ctrl+C stops both.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${API_PORT:-8787}"
URL="http://localhost:$PORT"
curl -sf "$URL/health" >/dev/null 2>&1 && { echo "something is already running on port $PORT. Stop it first."; exit 1; }
[ -d node_modules ] || npm ci --no-audit --no-fund
npm run build -w @bulwark/core >/dev/null
API_PORT="$PORT" node --import tsx packages/api/src/server.ts &
API=$!
trap 'kill "$API" 2>/dev/null || true' EXIT
for _ in $(seq 30); do curl -sf "$URL/health" >/dev/null 2>&1 && break; sleep 1; done
curl -sf "$URL/health" >/dev/null || { echo "the API did not start"; exit 1; }
VITE_API_BASE_URL="$URL" npm run dev:web
