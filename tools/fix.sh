#!/usr/bin/env bash
# Fixes what can be fixed automatically: syncs shared/ into every plugin, applies ESLint's
# and markdownlint's fixes, and formats the Python generators with ruff (if installed).
# Formatting is otherwise by hand. `npm run fix` runs it; then `npm run check`.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
tools/sync-shared.sh >/dev/null
node_modules/.bin/eslint --fix . || true
node_modules/.bin/markdownlint-cli2 --fix '**/*.md' || true
if command -v ruff >/dev/null 2>&1; then ruff format tools/ && ruff check --fix tools/ || true
elif command -v pipx >/dev/null 2>&1; then pipx run --spec ruff==0.17.8 ruff format tools/ && pipx run --spec ruff==0.17.8 ruff check --fix tools/ || true; fi
echo "Fixed what could be fixed. Run npm run check to see what's left."
