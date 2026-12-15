#!/usr/bin/env bash
# Redraws the site's rotating hero images from every theme's own drawing code.
# Needs Node 22.18 or newer and ImageMagick 7.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
build="$here/.heroes"
rm -rf "$build"
for plugin in "$here"/../plugins/*/; do
  name="$(basename "$plugin")"
  (cd "$plugin/hooks" && find . -name '*.ts' -print) | while read -r f; do
    mkdir -p "$build/$name/$(dirname "$f")"
    sed -E "s#from '(\.\.?/[a-zA-Z/-]+)'#from '\1.ts'#" "$plugin/hooks/$f" > "$build/$name/$f"
  done
done
node "$here/site-heroes.ts"
