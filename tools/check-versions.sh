#!/usr/bin/env bash
# Checks that every theme's plugin.json has the same version and that it is the newest entry
# in CHANGELOG.md. With a tag as the first argument (v1.2.0), also that the tag matches.
# Also that package.json's allowScripts approves the Claude Code version it pins, or npm ci
# skips its install script and `npx claude` has no binary.
# Needs jq. Run by CI on every pull request and before a release.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
versions="$(for f in "$root"/plugins/*/.claude-plugin/plugin.json; do printf '%s %s\n' "$(jq -r .version "$f")" "${f#"$root"/}"; done)"
distinct="$(cut -d' ' -f1 <<<"$versions" | sort -u)"
if [ "$(wc -l <<<"$distinct")" -ne 1 ]; then
  echo "The themes' versions differ; bump them together:"
  echo "$versions"
  exit 1
fi
# The newest released entry: "## [1.2.0](...) - <date>", below the Unreleased section.
changelog="$(grep -m1 -oE '^## \[[0-9]+\.[0-9]+\.[0-9]+\]' "$root/CHANGELOG.md" | tr -d '#[] ')"
if [ "$distinct" != "$changelog" ]; then
  echo "The themes are at $distinct but CHANGELOG.md's newest entry is ${changelog:-missing}."
  exit 1
fi
if [ -n "${1:-}" ] && [ "${1#v}" != "$distinct" ]; then
  echo "The tag $1 doesn't match the themes' version $distinct."
  exit 1
fi
pinned="$(jq -r '.devDependencies["@anthropic-ai/claude-code"]' "$root/package.json")"
approved="$(jq -r '.allowScripts // {} | keys[] | select(startswith("@anthropic-ai/claude-code@"))' "$root/package.json")"
if [ "$approved" != "@anthropic-ai/claude-code@$pinned" ]; then
  echo "package.json pins Claude Code $pinned but allowScripts approves ${approved:-nothing}."
  echo "Run: npm install-scripts approve @anthropic-ai/claude-code"
  exit 1
fi
echo "All $(wc -l <<<"$versions" | tr -d ' ') themes are at $distinct, matching CHANGELOG.md; Claude Code $pinned's install script is approved."
