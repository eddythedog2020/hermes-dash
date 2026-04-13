#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$ROOT_DIR"

echo "Running hermes-dash test suite from $PROJECT_ROOT"

cd "$PROJECT_ROOT"

if [ -f package.json ]; then
  echo "Installing npm dependencies (may take a while)..."
  npm install --silent
fi

echo "1) Lint (eslint)"
if npm run lint --silent; then
  echo "eslint passed"
else
  echo "eslint failed" >&2
  exit 1
fi

echo "2) Build (TypeScript + Vite)"
if npm run build --silent; then
  echo "build passed"
else
  echo "build failed" >&2
  exit 1
fi

echo "3) Static checks"
node ./tests/run_static_checks.js

echo "4) Regex-based targeted checks"
node ./tests/run_regex_tests.js

echo "All tests completed successfully."
