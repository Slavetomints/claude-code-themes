# Add a city

A city is one small data file; the skyline engine draws the rest. This is the best first contribution. First make sure your machine is [set up](getting-set-up.md), and that there is an [issue](commits-and-prs.md#issues-come-first) for it.

Everything below happens in `plugins/city-window/` unless it says otherwise. `<key>` is your city's short lowercase name, like `seattle`.

## 1. Copy Chicago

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

## 2. Register it

In `plugins/city-window/hooks/cities/index.ts`, import it and add it to `CITIES` under its key.

## 3. Offer it in the `city` option

In `plugins/city-window/.claude-plugin/plugin.json`, add `<key>` to `userConfig.city.options`. (The `city` option is `required`, with no default: each user picks a city.)

## 4. Add a test

In `plugins/city-window/tests/city.test.tsx`, add your city to the "every city draws every landmark" check (it iterates `CITIES`), or copy the Chicago tests and swap your city in.

## 5. Check it

```sh
claude plugin validate --strict plugins/city-window
claude plugin test plugins/city-window
```

Both must pass.

## 6. Render the previews

```sh
tools/preview.sh
```

This redraws every theme's previews, yours included; they land in `assets/city-window/<key>/` (`hero.png`, `seasons.png`, `times-of-day.png`, `weather.png`, `cards.png`). Look at them: do the landmarks read as your city? Commit only your city's folder; put the other themes' redrawn images back with `git checkout -- assets/ ':!assets/city-window/<key>'`.

## 7. Put it on the website

The site has a page per theme, so a new city needs one or the site build fails on the broken link.

- Copy these previews into `site/assets/img/`: `hero.png` to `<key>-hero.png`, `seasons.png` to `<key>-window.png`, `times-of-day.png` to `<key>-times.png`, `weather.png` to `<key>-weather.png`, `cards.png` to `<key>-card.png`.
- Add an entry to `site/_data/themes.yml`, copying an existing city's, with `plugin: city-window`, `city: <key>`, `id: <key>`, `color` set to your city's `name`, `hero`/`shot` set to the hero/window images, and `slide: <key>-hero.png`.
- Add a page at `site/_themes/<key>.md`: front matter `layout: theme`, `key: <key>`, `title`, and a `gallery` list of the window/times/weather/card images with captions; then a few sentences of prose. Copy another city's page. (City pages get the live in-browser explorer automatically.)
- Build the site and check the links resolve: `cd site && bundle exec jekyll build && bundle exec htmlproofer _site --disable-external --checks Links,Images,Scripts`.

## 8. Update the README and docs

- Add a row to the install table in the [README](../../README.md) and to the gallery and the install-them-all loops if present.
- Give the city its own page at `docs/cities/<key>.md` (copy another city's: a blurb, an at-a-glance list, the previews, and how to pick it), and add a row to the table in [`docs/city-window.md`](../city-window.md), which is the index. Running `tools/sync-site-docs.sh` renders it on the site.

## 9. Open a pull request

Title it like `feat(city): add <key>`. **Include screenshots** in the description (embed the regenerated previews, `seasons.png` especially) so the result can be reviewed without building. Tick the template's boxes. See [commits and pull requests](commits-and-prs.md) for the conventions.
