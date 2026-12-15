#!/usr/bin/env bash
# Copies shared/ (the engine every theme shares) into each theme plugin's hooks/shared/.
# A plugin can't load code from outside its own folder, so each carries its own copy.
# Edit shared/ at the repo root, never a plugin's copy, then run this.
# With --check, changes nothing and fails if any plugin's copy has drifted from shared/.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
status=0
for plugin in "$root"/plugins/*/; do
  target="${plugin%/}/hooks/shared"
  if [ "${1:-}" = "--check" ]; then
    if ! diff -rq "$root/shared" "$target" >/dev/null 2>&1; then
      echo "out of date: ${target#"$root"/} (run tools/sync-shared.sh)"
      status=1
    fi
  else
    rm -rf "$target"
    mkdir -p "$target"
    cp "$root"/shared/* "$target/"
    echo "synced ${target#"$root"/}"
  fi
done
exit $status
