#!/usr/bin/env bash
# Regenerates every theme's preview images in assets/<theme>/ from the plugins' own drawing code.
# With --gallery, also draws assets/cabin-window/gallery/: every weather at every light in every season.
# Needs Node 22.18 or newer (it runs TypeScript directly) and ImageMagick 7 (`magick`).
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
build="$here/.build"

# Node wants file extensions on imports; the plugin's modules leave them off.
copy() {
  # $1: the plugin to copy (default cabin-window). Every .ts under its hooks/, with
  # extensions added to relative imports.
  local src="$here/../plugins/${1:-cabin-window}/hooks"
  rm -rf "$build"
  mkdir -p "$build"
  (cd "$src" && find . -name '*.ts' -print) | while read -r f; do
    mkdir -p "$build/$(dirname "$f")"
    sed -E "s#from '(\.\.?/[a-zA-Z/-]+)'#from '\1.ts'#" "$src/$f" > "$build/$f"
  done
}

copy
node "$here/render.ts"
if [ "${1:-}" = "--gallery" ]; then
  copy
  node "$here/gallery.ts"
fi
copy city-window
node "$here/city.ts"
rm -rf "$build"
copy space-window
node "$here/space.ts"
copy neon-window
node "$here/neon.ts"
copy train-window
node "$here/train.ts"
copy campfire-window
node "$here/campfire.ts"
rm -rf "$build"
copy christmas-window
node "$here/christmas.ts"
rm -rf "$build"
copy newyear-window
node "$here/newyear.ts"
rm -rf "$build"
copy lighthouse-window
node "$here/lighthouse.ts"
rm -rf "$build"
copy garden-window
node "$here/garden.ts"
rm -rf "$build"
copy wrigleyville-window
node "$here/wrigleyville.ts"
rm -rf "$build"
copy workstation-window
node "$here/workstation.ts"
rm -rf "$build"
copy diner-window
node "$here/diner.ts"
rm -rf "$build"
