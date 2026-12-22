# Contributing

Thanks for wanting to help. There are two easy ways in:

- **Add a city** to the city theme. A city is one small data file; the skyline engine draws the rest. This is the best first contribution.
- **Add a whole theme.** More work, but the scaffolding below walks through every piece.

Ideas you don't want to build yourself are welcome as [issues](https://github.com/Slavetomints/claude-code-themes/issues/new/choose).

## Issues come first

Before you open a pull request, there should be an issue, and the PR should link it (`Closes #123`). This applies to a new theme or city, a bug fix, or any non-trivial change. It prevents duplicate work, lets us agree on direction before you build, and gives the change a paper trail. If an issue already exists, comment that you're taking it; if not, open one; if you're unsure, open one and ask. A typo fix or other tiny change can skip this. Automated PRs (dependabot, releases) are exempt, and a maintainer can waive the rule on a one-off with the `no-linked-issue-required` label.

## Getting set up

You need:

- **Node 22.18 or newer** (`node --version`). The tools are TypeScript run directly by Node, no build step.
- **ImageMagick 7** (`magick --version`), for rendering the preview images.
- **Claude Code** (`claude --version`), to validate and test plugins. Testing is offline and needs no login.
- **Ruby, Bundler and Jekyll**, only if you touch the promo site in `site/` (`cd site && bundle install`).

Then:

```sh
git clone https://github.com/Slavetomints/claude-code-themes
cd claude-code-themes
npm ci                 # the pinned CI tools (Claude Code, commitlint); the themes themselves have no deps
```

To try the themes while you work on them, install them from your clone: see [From a local clone](README.md#from-a-local-clone) in the README. After editing a plugin, run `/reload-plugins` in Claude Code to see the change, and `/welcome` to redraw the welcome card.

## How it fits together

- **The marketplace** (`.claude-plugin/marketplace.json`) lists one plugin per theme.
- **Each theme is a plugin** in `plugins/<theme>/`. Its only code module is `hooks/register.tsx`, which calls `registerTheme`. The drawing lives in a scene file next to it (for example `hooks/garden.ts`).
- **The shared engine** (seasons, the sun, weather, the welcome card, the skyline engine, the pixel font) lives in `shared/` at the repo root. A plugin can't load code from outside its own folder, so each plugin carries a **copy** in `plugins/<theme>/hooks/shared/`. You edit `shared/` at the root and run `tools/sync-shared.sh` to push the copies out (see [Changing the shared engine](#changing-the-shared-engine)).
- **The renderers** in `tools/` redraw each theme's preview images from its own drawing code. `tools/preview.sh` runs them all; `tools/site-heroes.sh` redraws the site's rotating heroes, the README showcase and the plugin icons.
- **The promo site** in `site/` (Jekyll) has a page per theme, built from `site/_data/themes.yml` and a short write-up in `site/_themes/`.

## Add a city

Everything below happens in `plugins/city-window/` unless it says otherwise. `<key>` is your city's short lowercase name, like `seattle`.

### 1. Copy Chicago

```sh
cp plugins/city-window/hooks/cities/chicago.ts plugins/city-window/hooks/cities/<key>.ts
```

Rename the export (`CHICAGO` to, say, `SEATTLE`) and fill in the fields. The types, with a comment on every field, are in `shared/city.ts`.

- **`name`**: the city's name, like `Seattle`. It is also the name of the city's color theme in `/theme`, and the welcome card's weather line.
- **`title`**: the big pixel letters on the welcome card when the user hasn't set their own, like `SEATTLE`. A to Z, spaces and hyphens.
- **`water`** (optional): water filling the view from `from` (a share of the width, 0 to 1) to the right edge, and whether it `freezes` in winter. Leave it out for an inland city; don't force water where a river or bay isn't a defining feature.
- **`facades`**: a handful of colors for the ordinary buildings between the landmarks, as `0xRRGGBB`.
- **`landmarks`**: the towers people will recognize, with real relative heights. Each has a `name`, where its middle stands (`at`, a share of the view's width), a main `color`, and `parts` built from simple shapes: `block`, `taper` (with optional `xbrace`), `cylinder`, `antenna`, `spire`, `pyramid`, `ring`, `bridge`, `screen`, and `eiffel`. In a part, `x` and `w` are pixels from the landmark's middle; `h`, `from`, `len` and `at` are shares of the view's height from the bottom. Chicago's file shows each in use.
- **`movers`**: what moves through the city: an elevated `train`, a Ferris `wheel`, `sailboats`, `planes`, summer `fireworks`, a `bridge` across the water (`suspension` like the Golden Gate or `arch` like the Harbour Bridge), and the `opera` shells. Make the landmarks make sense for the city.
- **`home`**: `{ lat, lon, timeZone, country }`; the city's weather, sun and local time come from here. `timeZone` is an IANA name, `country` a two-letter code.
- **`sky`** (optional): the city's own sky colors, if it isn't the usual blue. Leave out **`neon`** (that's the invented neon city).

Every city shares the theme's seasonal palettes in `palettes/`, so there are no terminal colors to pick.

### 2. Register it

In `plugins/city-window/hooks/cities/index.ts`, import it and add it to `CITIES` under its key.

### 3. Offer it in the `city` option

In `plugins/city-window/.claude-plugin/plugin.json`, add `<key>` to `userConfig.city.options`. (The `city` option is `required`, with no default: each user picks a city.)

### 4. Add a test

In `plugins/city-window/tests/city.test.tsx`, add your city to the "every city draws every landmark" check (it iterates `CITIES`), or copy the Chicago tests and swap your city in.

### 5. Check it

```sh
claude plugin validate --strict plugins/city-window
claude plugin test plugins/city-window
```

Both must pass.

### 6. Render the previews

```sh
tools/preview.sh
```

This redraws every theme's previews, yours included; they land in `assets/city-window/<key>/` (`hero.png`, `seasons.png`, `times-of-day.png`, `weather.png`, `cards.png`). Look at them: do the landmarks read as your city? Commit only your city's folder; put the other themes' redrawn images back with `git checkout -- assets/ ':!assets/city-window/<key>'`.

### 7. Put it on the website

The site has a page per theme, so a new city needs one or the site build fails on the broken link.

- Copy these previews into `site/assets/img/`: `hero.png` → `<key>-hero.png`, `seasons.png` → `<key>-window.png`, `times-of-day.png` → `<key>-times.png`, `weather.png` → `<key>-weather.png`, `cards.png` → `<key>-card.png`.
- Add an entry to `site/_data/themes.yml`, copying an existing city's, with `plugin: city-window`, `city: <key>`, `id: <key>`, `color` set to your city's `name`, `hero`/`shot` set to the hero/window images, and `slide: <key>-hero.png`.
- Add a page at `site/_themes/<key>.md`: front matter `layout: theme`, `key: <key>`, `title`, and a `gallery` list of the window/times/weather/card images with captions; then a few sentences of prose. Copy another city's page. (City pages get the live in-browser explorer automatically.)
- Build the site and check the links resolve: `cd site && bundle exec jekyll build && bundle exec htmlproofer _site --disable-external --checks Links,Images,Scripts`.

### 8. Update the README and docs

- Add a row to the install table in `README.md` and to the gallery and the install-them-all loops if present.
- Give the city its own page at `docs/cities/<key>.md` (copy another city's: a blurb, an at-a-glance list, the previews, and how to pick it), and add a row to the table in `docs/city-window.md`, which is the index.

### 9. Open a pull request

Title it like `feat(city): add <key>`. **Include screenshots** in the description (embed the regenerated previews, `seasons.png` especially) so the result can be reviewed without building. Tick the template's boxes.

## Add a whole theme

A theme is a bigger job. Build it in `plugins/<theme>/` and work down this checklist; the `cabin-window` and `garden-window` plugins are good references.

**The plugin**

- `.claude-plugin/plugin.json`: `version`, `displayName`, description, homepage `https://claude-themes.slavetomints.com/#<theme>`, `icon`, `network.hosts`, and any `userConfig`.
- `hooks/hooks.json` and `hooks/register.tsx` (calls `registerTheme(on, options, SPEC)`), plus your scene file.
- `palettes/<season>.json` for the four seasons, `tests/`, `tsconfig.json`.
- Add the plugin's copy of the shared engine with `tools/sync-shared.sh`.
- Add the theme's color-theme slug to `COLOR_THEMES` in `shared/theme.tsx`, then sync.

**Register it everywhere**

- A `marketplace.json` entry with the same description as `plugin.json`.
- Its scope in `scope-enum` in `commitlint.config.mjs` **and** in `.github/workflows/pr-title.yml` (the two lists must match).
- A `theme:` label (its accent color) and a rule in `.github/labeler.yml`.

**Previews, website and docs**

- A renderer in `tools/` called from `tools/preview.sh`; run it to produce `assets/<theme>/*.png`.
- Add the theme to `tools/site-heroes.ts` (showcase, rotating hero, icon) and run `tools/site-heroes.sh`.
- **Website**: a `site/_data/themes.yml` entry, a `site/_themes/<theme>.md` page with its gallery, the preview images copied into `site/assets/img/`, and removal from `site/_data/coming.yml` and the README roadmap if it was listed. Build the site and run htmlproofer.
- **Docs**: `docs/<theme>.md`, and the plugin's own `README.md` (80+ words of prose, install lines, the `/theme` step, a preview by absolute URL, and a **Network** line naming every host).
- Update the root `README.md`: the gallery, the install table, the install-them-all loops, and the Privacy table if the theme makes new requests.

**Version and changelog**

- Every theme shares one version. Bump all plugins' `plugin.json` versions together and add a `CHANGELOG.md` entry; `tools/check-versions.sh` checks both. (Adding a *city* does not bump the version; adding a *theme* does.)

## Changing the shared engine

Everything every theme shares lives in `shared/` at the repo root. Each plugin carries a copy in `plugins/<theme>/hooks/shared/`, because a plugin can't load code from outside its own folder. Edit `shared/` only, never a copy, then:

```sh
tools/sync-shared.sh
tools/sync-shared.sh --check
```

The check must pass before you commit. Never hand-edit a generated file (`plugins/campfire-window/hooks/stars.ts`, `plugins/space-window/hooks/land.ts`, the preview images, the site's engine bundle); regenerate it with the tool that owns it.

## Running it locally

```sh
claude plugin test plugins/<theme>        # offline, no login
claude plugin validate --strict plugins/<theme>   # add --profile directory for the directory checks
tools/preview.sh                          # every theme's preview images
cd site && bundle exec jekyll serve       # the promo site at http://localhost:4000
```

## Commit messages and pull requests

Commits and PR titles follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`, lowercase subject, at most 72 characters, no trailing period. For a new city that's `feat(city): add seattle`. The scope, when given, is a theme or `shared`, `site`, `tools`, `ci`, `deps` or `release`. A check on every PR says exactly what to fix.

Work on a branch named `type/scope/subject` (dashes for spaces); the PR title is set from the branch automatically. A PR that adds or changes what a theme draws **includes screenshots** of the result in its description (embed the regenerated previews), so the visual change is reviewable without building.

## Privacy

No accounts, keys, analytics or tracking, ever. If a change makes a new network request, name the host in the README's [Privacy](README.md#privacy) table, in that plugin's README, and in its `network.hosts` in `plugin.json`.
