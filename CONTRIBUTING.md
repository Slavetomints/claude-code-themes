# Contributing

Thanks for wanting to help. The easiest way in is a new city for the city theme: a city is one data file, and the skyline engine draws the rest. Ideas for whole new themes are welcome as [issues](https://github.com/Slavetomints/claude-code-themes/issues/new/choose).

## Add your city

You need Node 22.18 or newer and ImageMagick 7 (`magick`) for the previews, and Claude Code to check and test the plugin. Everything below happens in `plugins/city-window/` unless it says otherwise. `<key>` is your city's short lowercase name, like `seattle`.

### 1. Copy Chicago

```sh
cp plugins/city-window/hooks/cities/chicago.ts plugins/city-window/hooks/cities/<key>.ts
```

Rename the export (`CHICAGO` to, say, `SEATTLE`) and fill in the fields. The types, with a comment on every field, are in `shared/city.ts`.

- **`name`**: the city's name, like `Seattle`. It is also the name of the city's color theme in `/theme`, and the welcome card's weather line.
- **`title`**: the big pixel letters on the welcome card when the user hasn't set their own, like `SEATTLE`. A to Z, spaces and hyphens.
- **`water`** (optional): water filling the view from `from` (a share of the width, 0 to 1) to the right edge, and whether it `freezes` in winter. Leave it out for an inland city.
- **`facades`**: a handful of colors for the ordinary buildings between the landmarks, as `0xRRGGBB`.
- **`landmarks`**: the towers people will recognize. Each has a `name`, where its middle stands (`at`, a share of the view's width), a main `color`, and `parts` built from simple shapes:
  - `block`: a straight tower section; `windows` is `grid`, `bands`, `ribs` or `none`.
  - `taper`: a block narrowing as it rises (`w` at the bottom, `wTop` at the top); `xbrace` draws X-bracing.
  - `cylinder`: a round tower with rings of balconies.
  - `antenna`: a thin mast with a blinking beacon.
  - `spire`: a point on top.
  - `pyramid`: stepped tiers.
  - `ring`, `bridge`, `screen`: a ring of light, a sky-bridge, a facade screen.

  In a part, `x` and `w` are in pixels from the landmark's middle, and `h`, `from`, `len` and `at` are shares of the view's height measured up from the bottom of the window. Chicago's file shows each in use.
- **`movers`**: what moves through the city: an elevated `train` (with its `colors`), a Ferris `wheel` on a pier, `sailboats` in summer, `planes`, and summer `fireworks` on the weekdays you list (0 is Sunday).
- **`home`**: where the city is, `{ lat, lon, timeZone, country }`, like Chicago's `{ lat: 41.8781, lon: -87.6298, timeZone: 'America/Chicago', country: 'US' }`. The city's weather, sun and local time come from here. `timeZone` is an IANA name (`Europe/London`, `Asia/Tokyo`), and `country` a two-letter code.
- **`sky`** (optional): the city's own sky colors, if it isn't the usual blue.
- Leave out **`neon`**: that's for the invented neon city.

Every city shares the theme's seasonal palettes in `palettes/`, so there are no colors to pick for the terminal.

### 2. Register it

In `plugins/city-window/hooks/cities/index.ts`, import it and add it to `CITIES` under its key:

```ts
import { SEATTLE } from './seattle'

export const CITIES: Record<string, City> = {
  chicago: CHICAGO,
  seattle: SEATTLE,
}
```

### 3. Offer it in the `city` option

In `plugins/city-window/.claude-plugin/plugin.json`, add `<key>` to `userConfig.city.options`.

### 4. Add a test

In `plugins/city-window/tests/city.test.tsx`, add a test that draws your city in every weather and checks the welcome card's title fits. Copy the two Chicago tests that do this ("every landmark and every weather draws without trouble" and "the welcome card carries the city name across its sky") and swap in your city.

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

This redraws every theme's previews, yours included: they land in `assets/city-window/<key>/` (`hero.png`, `seasons.png`, `times-of-day.png`, `weather.png`, `cards.png`). Look at them. Do the landmarks read as your city? Commit only your city's folder; put the other themes' redrawn images back with `git checkout -- assets/ ':!assets/city-window/<key>'`.

To see it live, install the theme from your clone (see [From a local clone](README.md#from-a-local-clone)), set the `city` option to `<key>` with `/plugin configure city-window@slavetomints-themes`, pick your city's name in `/theme`, and run `/reload-plugins` after each edit.

### 7. Put it on the site and in the README

- Copy `assets/city-window/<key>/hero.png` to `site/assets/img/<key>-hero.png` and `seasons.png` to `site/assets/img/<key>-window.png`.
- Add an entry to `site/_data/themes.yml`, copying Chicago's, with `plugin: city-window`, `city: <key>`, `id: <key>` (the section's anchor on the page), `color` set to your city's `name`, `hero` and `shot` set to the two images, and `slide: <key>-hero.png` for the rotating hero.
- Add a row to the install table in `README.md`: the city's name, `city-window@slavetomints-themes` with `city` set to `<key>`, and its name in `/theme`.

### 8. Open a pull request

Title it like `feat(city): add <key>`. Include the welcome card preview (`assets/city-window/<key>/hero.png`) in the description, and tick the boxes in the template.

## Changing the shared engine

Everything every theme shares (seasons, the sun, weather, the welcome card, the skyline engine) lives in `shared/` at the repository root. Each plugin carries a copy in `plugins/<theme>/hooks/shared/`, because a plugin can't load code from outside its own folder. Edit `shared/` only, never a copy, then:

```sh
tools/sync-shared.sh
tools/sync-shared.sh --check
```

The check must pass before you commit.

## Commit messages

Commits and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`, with a lowercase subject. For a new city that's `feat(city): add seattle`. The scope, when you give one, is a theme (`cabin`, `city`, `space`, `neon`, `train`, `campfire`) or `shared`, `site`, `tools`, `ci`, `deps` or `release`. A check on every pull request says exactly what to fix if one doesn't fit.

## Checking and testing

For each plugin you changed:

```sh
claude plugin validate --strict plugins/<theme>
claude plugin test plugins/<theme>
```

The rest of the workflow (the layout, previews, the site) is in the README's [Development](README.md#development) section.

## Privacy

No accounts, keys, analytics or tracking, ever. If a change makes a new network request, name the host in the README's [Privacy](README.md#privacy) table, in that plugin's README, and in its `network.hosts` in `plugin.json`.
