# claude-code-themes

A Claude Code plugin marketplace (`slavetomints-themes`) of pixel-art terminal themes. One plugin per theme, all on one shared engine. Each theme draws a view above the prompt, a welcome card (`/welcome`), and a seasonal color theme; it follows the real season, sun and weather. `/theme` switches between installed themes.

## Layout

- `.claude-plugin/marketplace.json`: the marketplace; one entry per theme.
- `shared/`: the engine (seasons, sun, weather, welcome card, skyline engine, pixels, font).
- `plugins/<theme>/`: each theme. `hooks/register.tsx` is its only module; `hooks/shared/` is a copy of `shared/`.
- `docs/<theme>.md`: each theme's docs. `assets/<theme>/`: its previews. `assets/showcase/`: the README's animated showcase and gallery.
- `site/`: the Jekyll promo site, live at claude-themes.slavetomints.com via `.github/workflows/site.yml`.
- `tools/`: renderers and build scripts.

## Rules

- Edit `shared/` only at the root, never `plugins/*/hooks/shared/`. Then run `tools/sync-shared.sh` and `tools/sync-shared.sh --check` (must pass before committing).
- A plugin can't import from outside its own folder.
- Never hand-edit generated files; regenerate them:
  - `plugins/campfire-window/hooks/stars.ts`: `python3 tools/build-sky.py`
  - `plugins/space-window/hooks/land.ts`: `python3 tools/build-land-mask.py ne_110m_land.geojson` (Natural Earth 1:110m land)
  - `assets/<theme>/*.png`: `tools/preview.sh` (`--gallery` for the cabin's full gallery)
  - `assets/showcase/*`, `site/assets/img/rotate-*.png`, `plugins/*/.claude-plugin/icon.png`: `tools/site-heroes.sh`
  - `assets/social-preview.png`, `site/assets/img/og.png`: `node tools/social.ts` (after `tools/site-heroes.sh`)
- Never commit `plugins/*/.claude-plugin/types/`, `tools/.build/`, `tools/.heroes/`, `tools/.social/`, `site/_site/` or `site/.jekyll-cache/` (all gitignored).

## Commands

```sh
claude plugin validate --strict plugins/<theme>        # also: --profile directory
claude plugin validate --strict .                      # the marketplace
claude plugin test plugins/<theme>                     # offline, no login needed
tools/sync-shared.sh && tools/sync-shared.sh --check
tools/preview.sh                                       # every theme's previews
tools/site-heroes.sh                                   # showcase, gallery, icons, site hero
cd site && bundle install && bundle exec jekyll serve --port 4000
```

The renderers need Node 22.18+ and ImageMagick 7. CI in `.github/workflows/`: `test.yml` (sync check, strict validation, tests for all six), `codeql.yml`, `links.yml` (lychee over the Markdown), `labeler.yml` (labels from `.github/labeler.yml`), `site.yml` (builds on PRs, deploys from main). Dependabot (`.github/dependabot.yml`) updates the pinned actions and the site's gems weekly. Actions are pinned to commit SHAs.

## Adding a city

Follow CONTRIBUTING.md "Add your city": data file in `plugins/city-window/hooks/cities/`, register in `cities/index.ts`, add the key to the `city` option in `plugin.json`, a test, previews (`assets/city-window/<key>/`), a `site/_data/themes.yml` entry with `city` and `id`, and a README install-table row.

## Adding a theme

- `plugins/<theme>/`: `.claude-plugin/plugin.json` (version, `displayName`, description, homepage `https://claude-themes.slavetomints.com/#<theme>`, `icon`, `network.hosts`, userConfig), `hooks/hooks.json`, `hooks/register.tsx` calling `registerTheme(on, options, SPEC)`, `palettes/<season>.json`, `tests/`, `tsconfig.json`.
- Its color theme slug in `COLOR_THEMES` in `shared/theme.tsx`, then sync.
- Plugin README: 80+ words of prose (the directory refuses under 40), install lines, the `/theme` step, a preview by absolute URL, a **Network** line naming every host.
- Any third-party data: its license file in the plugin.
- A `marketplace.json` entry with the same description as `plugin.json`.
- `docs/<theme>.md`, previews (a renderer in `tools/` called from `tools/preview.sh`), the showcase and icon in `tools/site-heroes.ts`.
- README: the themes gallery, the install table, the install-them-all loops (bash and PowerShell), the Privacy table if it makes new requests.
- `site/_data/themes.yml`; remove it from `site/_data/coming.yml` and the README roadmap if it was there.
- A CHANGELOG entry.

## Versions

Every theme shares one version. On each release, bump all six `plugin.json` versions together and add a CHANGELOG entry, unless told otherwise.

## Privacy

No keys, accounts, analytics or tracking. Any new network request gets named in the root README's Privacy table, that plugin's README Network line, and its `network.hosts`. User-Agent: `claude-code-themes (a Claude Code plugin)`.

## Plugin directory limits

Plugin README of at least 40 words of prose; under 512 files per plugin; non-image files over 256 KiB get held for review; an icon of 512 to 2048 px. Check with `claude plugin validate --profile directory --strict plugins/<theme>`.

## Voice

Plain and specific. No em dashes, no hype or marketing words.

## Git

Work on a branch and open a PR. Never merge, release, push to main or force push without asking the owner.
