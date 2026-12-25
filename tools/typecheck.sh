#!/usr/bin/env bash
# Type-checks the renderers and build scripts in tools/, which run on Node's type stripping
# (types dropped, never checked). Each renderer reads one theme's drawing code from a copy
# in tools/.build/ (as tools/preview.sh makes it), so each is checked against its own copy;
# site-heroes.ts reads every theme from tools/.heroes/ (as tools/site-heroes.sh makes it).
# Needs `npm ci` first (TypeScript and Node's types are in package.json).
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
tsc="$root/node_modules/.bin/tsc"
[ -x "$tsc" ] || { echo "No TypeScript in node_modules: run npm ci first." >&2; exit 2; }

# Copies a plugin's hooks/*.ts to $2 with extensions added to relative imports, as Node needs,
# plus shared/theme.tsx (no JSX in it) as theme.ts, since the drawing code imports its types.
copy() {
  local src="$root/plugins/$1/hooks" dest="$2"
  (cd "$src" && find . -name '*.ts' -print) | while read -r f; do
    mkdir -p "$dest/$(dirname "$f")"
    sed -E "s#from '(\.\.?/[a-zA-Z/-]+)'#from '\1.ts'#" "$src/$f" > "$dest/$f"
  done
  sed -E "s#from '(\.\.?/[a-zA-Z/-]+)'#from '\1.ts'#" "$src/shared/theme.tsx" > "$dest/shared/theme.ts"
}

# Checks the given tools/ files against tools/tsconfig.json.
check() {
  local list config="$here/.tsconfig.check.json"
  list=$(printf '"%s",' "$@")
  printf '{ "extends": "./tsconfig.json", "files": ["claude-code.d.ts", %s] }\n' "${list%,}" > "$config"
  "$tsc" -p "$config" || status=1
  rm -f "$config"
}

status=0
trap 'rm -rf "$here/.build" "$here/.heroes" "$here/.tsconfig.check.json"' EXIT

# Each renderer and the theme whose drawing code it reads.
for pair in render.ts:cabin-window gallery.ts:cabin-window city.ts:city-window space.ts:space-window \
  neon.ts:neon-window train.ts:train-window train-frames.ts:train-window campfire.ts:campfire-window \
  christmas.ts:christmas-window newyear.ts:newyear-window lighthouse.ts:lighthouse-window \
  garden.ts:garden-window wrigleyville.ts:wrigleyville-window workstation.ts:workstation-window \
  diner.ts:diner-window; do
  rm -rf "$here/.build"
  copy "${pair#*:}" "$here/.build"
  check "${pair%%:*}"
done

rm -rf "$here/.heroes"
for plugin in "$root"/plugins/*/; do copy "$(basename "$plugin")" "$here/.heroes/$(basename "$plugin")"; done
check site-heroes.ts

# The rest read no theme code.
check build-site-docs.ts social.ts a11y.ts

exit "$status"
