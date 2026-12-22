#!/usr/bin/env bash
# Bundles the city engine for the promo site's live explorer into
# site/assets/js/city-engine.js. The explorer (site/assets/js/city-explorer.js)
# runs this real engine on a <canvas>, so each city page animates for real.
# Self-hosted output: no third-party requests at runtime. Rerun after changing
# anything under plugins/city-window/hooks/ (the engine) or cities/.
# Needs Node and network access for esbuild (fetched via npx, pinned).
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
hooks="$root/plugins/city-window/hooks"
entry="$hooks/_web-entry.ts"

cleanup() { rm -f "$entry"; }
trap cleanup EXIT

cat > "$entry" <<'TS'
// Generated entry: exposes the city engine on window.CityEngine for the site. Not shipped in the plugin.
import { CITIES } from './cities/index'
import { CLEAR, PRESETS } from './shared/conditions'
import { rng } from './shared/pixels'
import { makeSkyline, stepSkyline, paintSkyline, skylineCells, strikeSkyline } from './shared/skyline'

;(globalThis as Record<string, unknown>).CityEngine = {
  CITIES, CLEAR, PRESETS, rng, makeSkyline, stepSkyline, paintSkyline, skylineCells, strikeSkyline,
}
TS

npx --yes esbuild@0.25.0 "$entry" \
  --bundle --format=iife --minify --target=es2020 \
  --outfile="$root/site/assets/js/city-engine.js"

echo "wrote site/assets/js/city-engine.js"
