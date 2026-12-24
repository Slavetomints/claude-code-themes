#!/usr/bin/env bash
# Runs every check CI runs, in one go, and prints a summary: the shared-engine sync, the
# version check, the tools' types, ESLint, the marketplace and each plugin's strict and
# directory validation and tests, the playground bundles, Markdown, and, when they're
# installed, typos, actionlint (with shellcheck), yamllint and ruff. Exits non-zero if any
# check fails; a check whose tool isn't installed is skipped and listed, not failed.
# Needs `npm ci` first. `npm run check` runs it; `--site` also builds the site and runs
# htmlproofer (needs Ruby and Bundler) and the axe check (needs a browser:
# `npx playwright install chromium-headless-shell`).
set -uo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root" || exit 2
[ -x node_modules/.bin/claude ] || { echo "No node_modules: run npm ci first." >&2; exit 2; }
bin="$root/node_modules/.bin"
log="$(mktemp)"
tmp="$(mktemp -d)"
trap 'rm -rf "$log" "$tmp"' EXIT

passed=() failed=() skipped=()

# run <name> <command...>: runs it quietly, shows the output only if it fails.
run() {
  local name="$1"; shift
  printf '%-44s' "$name"
  if "$@" >"$log" 2>&1; then
    echo "pass"; passed+=("$name")
  else
    echo "FAIL"; failed+=("$name"); sed 's/^/    /' "$log" | tail -n 40
  fi
}

# skip <name> <how to get it>
skip() { printf '%-44s%s\n' "$1" "skipped ($2)"; skipped+=("$1: $2"); }

# Whether a command is installed and runs (a pyenv or asdf shim can exist without one).
have() { "$1" --version >/dev/null 2>&1; }

# The shellcheck to use: installed, or run through pipx; empty if neither.
shellcheck=""
if have shellcheck; then shellcheck="$(command -v shellcheck)"
elif have pipx; then
  shellcheck="$tmp/shellcheck"
  printf '#!/bin/sh\nexec pipx run --spec shellcheck-py==0.11.0.1 shellcheck "$@"\n' > "$shellcheck"
  chmod +x "$shellcheck"
fi

run "shared engine copies match shared/" tools/sync-shared.sh --check
run "versions and changelog agree" tools/check-versions.sh
run "tools/ type-checks" tools/typecheck.sh
run "eslint" "$bin/eslint" --max-warnings 0 .
run "markdownlint" "$bin/markdownlint-cli2" '**/*.md'
run "marketplace validates" "$bin/claude" plugin validate --strict .
for plugin in plugins/*/; do
  name="$(basename "$plugin")"
  run "$name validates" "$bin/claude" plugin validate --strict --profile directory "$plugin"
  run "$name tests" "$bin/claude" plugin test "$plugin"
done
run "city playground bundle" tools/build-city-engine.sh --check
for page in site/_themes/*.md; do
  if grep -q '^playground: true' "$page"; then
    theme="$(basename "$page" .md)"
    run "$theme playground bundle" tools/build-theme-engine.sh "$theme" --check
  fi
done

if have typos; then run "typos" typos; else skip "typos" "cargo install typos-cli, or brew install typos-cli"; fi
if [ -n "$shellcheck" ]; then run "shellcheck" "$shellcheck" tools/*.sh
else skip "shellcheck" "your package manager's shellcheck, or pipx"; fi
if have actionlint; then
  if [ -n "$shellcheck" ]; then run "actionlint" actionlint -shellcheck "$shellcheck"
  else run "actionlint (without shellcheck)" actionlint -shellcheck=; fi
else skip "actionlint" "go install github.com/rhysd/actionlint/cmd/actionlint@latest, or brew install actionlint"; fi
if have yamllint; then run "yamllint" yamllint --strict .
elif have pipx; then run "yamllint" pipx run --spec yamllint==1.38.0 yamllint --strict .
else skip "yamllint" "pipx install yamllint"; fi
if have ruff; then run "ruff" sh -c 'ruff check tools/ && ruff format --check tools/'
elif have pipx; then run "ruff" sh -c 'pipx run --spec ruff==0.17.8 ruff check tools/ && pipx run --spec ruff==0.17.8 ruff format --check tools/'
else skip "ruff" "pipx install ruff"; fi

if [ "${1:-}" = "--site" ]; then
  if have bundle; then
    run "site builds" sh -c 'tools/sync-site-docs.sh && cd site && bundle exec jekyll build -q'
    run "htmlproofer" sh -c 'cd site && bundle exec htmlproofer _site --disable-external --checks Links,Images,Scripts'
    if node -e "import('playwright').then(p => p.chromium.launch()).then(b => b.close()).catch(() => process.exit(1))" >/dev/null 2>&1; then
      run "site accessibility (axe)" node tools/a11y.ts site/_site
    else skip "site accessibility (axe)" "npx playwright install chromium-headless-shell"; fi
  else skip "site" "Ruby and Bundler, then cd site && bundle install"; fi
fi

echo
echo "${#passed[@]} passed, ${#failed[@]} failed, ${#skipped[@]} skipped."
for s in "${skipped[@]}"; do echo "  skipped: $s"; done
if [ "${#failed[@]}" -gt 0 ]; then
  for f in "${failed[@]}"; do echo "  FAILED: $f"; done
  exit 1
fi
