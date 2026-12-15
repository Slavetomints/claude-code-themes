#!/usr/bin/env bash
# Regenerates the preview images in assets/ from the plugin's own drawing code.
# With --gallery, also draws assets/gallery/: every weather at every light in every season.
# Needs Node 22.18 or newer (it runs TypeScript directly) and ImageMagick 7 (`magick`).
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
hooks="$here/../plugins/cabin-window/hooks"
build="$here/.build"

# Node wants file extensions on imports; the plugin's modules leave them off.
copy() {
  rm -rf "$build"
  mkdir -p "$build"
  for f in "$hooks"/*.ts; do
    sed -E "s#from '\./([a-z-]+)'#from './\1.ts'#" "$f" > "$build/$(basename "$f")"
  done
}

copy
node "$here/render.ts"
if [ "${1:-}" = "--gallery" ]; then
  copy
  node "$here/gallery.ts"
fi
rm -rf "$build"
