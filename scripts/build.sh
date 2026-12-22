#!/usr/bin/env bash
set -euo pipefail

# Ensure Homebrew Node/npm are on PATH on macOS if not already present
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> Aethergate Production Build"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Error: node and npm are required to build Aethergate." >&2
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "==> Installing dependencies..."
  npm ci --no-audit --no-fund || npm install --no-audit --no-fund
fi

echo "==> Cleaning previous build output..."
rm -rf dist

echo "==> Running TypeScript typecheck and Vite production build..."
npm run build

echo "==> Build complete! Output written to: $ROOT_DIR/dist"
ls -lh dist/
