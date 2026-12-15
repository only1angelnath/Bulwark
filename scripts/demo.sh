#!/usr/bin/env bash
# One command to start the demo. TODO: start API + web together.
set -euo pipefail
npm run dev:api &
npm run dev:web
