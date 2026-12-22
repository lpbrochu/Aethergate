#!/usr/bin/env bash
set -euo pipefail

# Ensure Homebrew Node/npm are on PATH on macOS if not already present
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

PORT="${PORT:-4173}"

# Build the production bundle
"$ROOT_DIR/scripts/build.sh"

echo ""
echo "==> Starting Aethergate preview server on http://localhost:${PORT} ..."
echo "    Press Ctrl+C to stop."
exec npx vite preview --port "$PORT" --host --open
