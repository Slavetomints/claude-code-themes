#!/usr/bin/env bash
# Bundles one theme's scene engine for the promo site's live playground into
# site/assets/js/<plugin>-engine.js, exposing window.ThemeEngine for
# site/assets/js/theme-explorer.js to run on a <canvas>. Self-hosted output: no
# third-party requests at runtime. Rerun after changing the theme's drawing.
# Needs Node and network access for esbuild (fetched via npx, pinned).
#
# Usage: tools/build-theme-engine.sh <plugin> [--check]
#   --check builds to a temp file and fails if it differs from the committed
#   bundle, instead of overwriting it (for CI).
set -euo pipefail

plugin="${1:-}"
[ -z "$plugin" ] && { echo "usage: $0 <plugin> [--check]" >&2; exit 2; }
check=false
[ "${2:-}" = "--check" ] && check=true

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
hooks="$root/plugins/$plugin/hooks"
[ -d "$hooks" ] || { echo "no such plugin: $plugin" >&2; exit 2; }
entry="$hooks/_web-entry.ts"
committed="$root/site/assets/js/$plugin-engine.js"

out="$committed"; tmp=""
if $check; then tmp="$(mktemp)"; out="$tmp"; fi
cleanup() { rm -f "$entry" "$tmp"; }
trap cleanup EXIT

# Each theme's entry maps its own make/step/paint/cells into a common ThemeEngine.
case "$plugin" in
  christmas-window)
    cat > "$entry" <<'TS'
import { makeRoom, stepRoom, paintRoom, roomCells } from './room'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'Christmas', columns: COLS, rows: ROWS,
  controls: [
    { key: 'stage', label: 'The night', values: [{ v: 'eve', label: 'Eve' }, { v: 'visit', label: 'Midnight' }, { v: 'morning', label: 'Morning' }] },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { stage: 'eve', weather: 'snow' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: 'night' as const }
    const r = makeRoom('view', COLS, ROWS, 'winter', cond, { scene: state.stage })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepRoom(r, rand)
    return { columns: COLS, rows: ROWS, step: () => stepRoom(r, rand), cells: () => roomCells(r, paintRoom(r)) }
  },
}
TS
    ;;
  newyear-window)
    cat > "$entry" <<'TS'
import { makeScene, stepScene, paintScene, sceneCells } from './skyline'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
const COLS = 120, ROWS = 12
const cap = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, ' ')
const weather = Object.keys(PRESETS).map((k) => ({ v: k, label: cap(k) }))
;(globalThis as Record<string, unknown>).ThemeEngine = {
  name: 'New Year', columns: COLS, rows: ROWS,
  controls: [
    { key: 'stage', label: 'Midnight', values: [{ v: 'eve', label: 'Before' }, { v: 'countdown', label: 'Countdown' }, { v: 'midnight', label: 'Midnight' }, { v: 'after', label: 'After' }] },
    { key: 'weather', label: 'Weather', values: weather },
  ],
  defaults: { stage: 'countdown', weather: 'clear' },
  make(state: Record<string, string>) {
    const cond = { ...CLEAR, ...(PRESETS[state.weather] || {}), phase: 'night' as const }
    const s = makeScene('view', COLS, ROWS, 'winter', cond, { scene: state.stage })
    const rand = rng(7)
    for (let i = 0; i < 60; i++) stepScene(s, rand)
    return { columns: COLS, rows: ROWS, step: () => stepScene(s, rand), cells: () => sceneCells(s, paintScene(s)) }
  },
}
TS
    ;;
  *)
    echo "no web entry defined for $plugin yet" >&2; exit 2 ;;
esac

npx --yes esbuild@0.25.0 "$entry" \
  --bundle --format=iife --minify --target=es2020 \
  --outfile="$out"

if $check; then
  if ! diff -q "$committed" "$tmp" >/dev/null 2>&1; then
    echo "out of date: site/assets/js/$plugin-engine.js (run tools/build-theme-engine.sh $plugin)" >&2
    exit 1
  fi
  echo "site/assets/js/$plugin-engine.js is up to date"
else
  echo "wrote site/assets/js/$plugin-engine.js"
fi
