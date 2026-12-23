#!/usr/bin/env bash
# Regenerates the site's /docs section (site/_docs/ and site/assets/docs/) from the
# repo's docs/ markdown. Both are generated and gitignored; run this before building
# the site locally, and CI runs it before the site build. See tools/build-site-docs.ts.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
node "$here/build-site-docs.ts"
