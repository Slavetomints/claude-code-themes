# Add a whole theme

A theme is a bigger job than [adding a city](add-a-city.md). Build it in `plugins/<theme>/` and work down this checklist; the `cabin-window` and `garden-window` plugins are good references. First make sure your machine is [set up](getting-set-up.md), and that there is an [issue](commits-and-prs.md#issues-come-first) for it.

New to how the drawing works? Read [how a scene is drawn](how-a-scene-is-drawn.md) first: the four functions every scene has, how pixels become terminal cells, and one real piece of a scene followed from start to finish.

## The plugin

- `.claude-plugin/plugin.json`: `version`, `displayName`, description, homepage `https://claude-themes.slavetomints.com/#<theme>`, `icon`, `network.hosts`, and any `userConfig`.
- `hooks/hooks.json` (`{ "modules": ["./shared/register.tsx"] }`) and `hooks/spec.tsx` (exports `specFor: SpecFor`, returning your `ThemeSpec`), plus your scene file. Copy both from another theme; the spec makes no engine calls.
- `palettes/<season>.json` for the four seasons, `tests/`, `tsconfig.json`.
- Add the plugin's copy of the shared engine with `tools/sync-shared.sh`.
- Add the theme's color-theme slug to `COLOR_THEMES` in `shared/theme.tsx`, then sync.

## Register it everywhere

- A `marketplace.json` entry with the same description as `plugin.json`.
- Its scope in `scope-enum` in `commitlint.config.mjs` **and** in `.github/workflows/pr-title.yml` (the two lists must match).
- A `theme:` label (its accent color) and a rule in `.github/labeler.yml`.

## Previews, website and docs

- A renderer in `tools/` called from `tools/preview.sh`; run it to produce `assets/<theme>/*.png`.
- Add the theme to `tools/site-heroes.ts` (showcase, rotating hero, icon) and run `tools/site-heroes.sh`.
- In both, draw the same pixels on any run: give every scene a fixed `now` if it reads the clock, and pass a seeded `rng` to every step and paint (a step or paint left to `Math.random` changes the images each run). Then a rerun with no code change leaves the working tree clean.
- **Website**: a `site/_data/themes.yml` entry, a `site/_themes/<theme>.md` page with its gallery, the preview images copied into `site/assets/img/`, and removal from `site/_data/coming.yml` and the README roadmap if it was listed. Build the site and run htmlproofer.
- **A live playground**: add the theme's entry to `tools/build-theme-engine.sh` (map its scene's make/step/paint/cells into a `window.ThemeEngine` with the controls that fit it; the welcome card comes from the theme's spec on its own, or set `card(state)` in the entry when it needs more), run `tools/build-theme-engine.sh <theme>` to build `site/assets/js/<theme>-engine.js`, and set `playground: true` in the `site/_themes/<theme>.md` page so the explorer appears.
- **Docs**: `docs/<theme>.md`, and the plugin's own `README.md` (80+ words of prose, install lines, the `/theme` step, a preview by absolute URL, a **Network** line naming every host, and a **What it runs, reads, writes and sends** section copied from another theme's README and fitted to this one's hosts, files and feeds). Running `tools/sync-site-docs.sh` renders the doc on the site.
- Update the root [README](../../README.md): the gallery, the install table, the install-them-all loops, and the Privacy table if the theme makes new requests.

## Version and changelog

- Every theme shares one version. Bump all plugins' `plugin.json` versions together, and in `CHANGELOG.md` add the theme under Unreleased's **Added** and turn Unreleased into the new version (see [releasing](maintaining.md#releasing)); `tools/check-versions.sh` checks both. (Adding a *city* does not bump the version; adding a *theme* does.)

When it is ready, open a pull request following [commits and pull requests](commits-and-prs.md).

Once it's released, list it in the Claude directory following [list the themes in the Claude directory](list-in-the-claude-directory.md).
