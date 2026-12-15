# claude-code-themes

Pixel-art themes for [Claude Code](https://claude.com/claude-code) that follow the real world: the season, where the sun is right now, and the weather outside your door.

![A snowy night at the cabin](assets/cabin-window/hero.png)

- [Themes](#themes)
- [What every theme does](#what-every-theme-does)
- [Requirements](#requirements)
- [Installation](#installation)
- [Setting up](#setting-up)
- [Using it](#using-it)
- [Options](#options)
- [Updating and uninstalling](#updating-and-uninstalling)
- [Troubleshooting](#troubleshooting)
- [Privacy](#privacy)
- [Roadmap](#roadmap)
- [Development](#development)
- [License](#license)

## Themes

| Theme | What you see | Docs |
| --- | --- | --- |
| **Cabin** (`cabin-window`) | A window above the prompt looking out on a lake in the woods, and a log cabin on the welcome card. Ducks in spring, a rowboat in summer, falling leaves in autumn, a frozen lake in winter. | [docs/cabin-window.md](docs/cabin-window.md) |
| **Space Station** (`space-window`) | A space station's cupola looking down at the Earth wherever the real ISS is right now: the terminator sweeping by every 45 minutes, city lights and lightning on the night side, the aurora as bright as tonight's K index, and your own weather when the station passes over you. The station itself on the welcome card. | [docs/space-window.md](docs/space-window.md) |
| **Neon City** (`neon-window`) | An invented neon megacity, Halcyon: its skyline from a high floor, glowing signs, holographic billboards, flying cars and searchlights in the smog, and the whole megacity on the welcome card: a megastructure, a holographic jellyfish, an airship, light trails and a channel mirroring it all. | [docs/neon-window.md](docs/neon-window.md) |
| **Train** (`train-window`) | A steam train's carriage window with rolling country sliding past in layers: patchwork hills, forests, stone villages, river bridges, stations and cobblestone tunnels. A steam locomotive crossing a viaduct on the welcome card. | [docs/train-window.md](docs/train-window.md) |
| **Campfire** (`campfire-window`) | A camp under the real night sky: every star to magnitude 5, the planets and the Moon at its true phase exactly where they stand right now for your location, the Milky Way on a dark night, and shooting stars (dozens more on the big meteor showers' peak nights). The whole horizon around the camp above the prompt; a clearing in the mountains with a tent and the constellations traced across the sky on the welcome card. The fire sputters in the rain and smolders in a downpour. | [docs/campfire-window.md](docs/campfire-window.md) |
| **City** (`city-window`) | A high-rise window looking out at a city skyline, Chicago first: Willis Tower and the Hancock, the L, Lake Michigan and the Navy Pier wheel. Windows light up after dark, beacons blink, and low cloud swallows the towers on gloomy days. | [docs/city-window.md](docs/city-window.md) |

More are on the way; see the [roadmap](#roadmap).

![The window through the seasons](assets/cabin-window/seasons-window.png)

## What every theme does

- **A view above the prompt** that stays with you while you work: a window onto the theme's world, drawn in true-color pixel art.
- **A welcome card** at the top of each session, with the time, the weather, your repo and branch, the model and effort, what the session has cost and your rate limits. Bring it back any time with `/welcome`.
- **The four seasons**, from the calendar for your hemisphere: south of the equator, January is summer (or pin one with the `season` option).
- **The time of day** from the sun's real position at your location: dawn, day, dusk and night. At night the stars come out and the lights come on.
- **Live weather** from the National Weather Service (Open-Meteo outside the US), checked every 15 minutes. Every condition NWS reports has a look of its own: rain on the glass, snow piling in the pane corners, lightning bolts, fog that swallows the distance, smoke that turns the sun red, a funnel cloud on the horizon. Nothing is made up: it only storms on screen when it is storming outside.
- **A terminal color theme for the place** (**Cabin**, **Chicago**, **Campfire** and the rest) whose colors change with the season by themselves. With several themes installed, `/theme` switches between them.

![Every weather on one sheet](assets/cabin-window/weather.png)

## Requirements

- **Claude Code** 2.1 or newer, with plugin support (`claude --version` to check).
- **A terminal with true color** (24-bit color) that **draws block characters itself** rather than from your font, so the pixels tile without gaps. Alacritty, kitty, WezTerm, Ghostty, foot and iTerm2 all do. The art uses half blocks, quarter blocks and quadrants (`▀ ▂ ▆ ▌ ▖ ▗ ▘ ▝ ▚ ▞`) at two by four pixels per cell.
- **Room to draw:** at least 60 columns for the welcome card's art, and about 10 free rows above the prompt for the view (it shrinks to 7 rows, and steps aside on very short terminals).
- **Optional, for weather:** a town name or coordinates. Without one, the themes still follow the clock and the calendar.

## Installation

### From GitHub (recommended)

In Claude Code, add this repository as a plugin marketplace, then install the theme you want:

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install cabin-window@claude-code-themes
```

For another theme, install `city-window`, `space-window`, `neon-window`, `train-window` or `campfire-window` (each `@claude-code-themes`) instead, or as well: install as many as you like, and `/theme` picks which one shows (each theme draws only while its own color theme is picked).

Or from your shell:

```sh
claude plugin marketplace add Slavetomints/claude-code-themes
claude plugin install cabin-window@claude-code-themes
```

The theme starts drawing in your next session, or right away after `/reload-plugins`.

### From a local clone

Useful if you want to change things or follow the latest work:

```sh
git clone https://github.com/Slavetomints/claude-code-themes.git
claude plugin marketplace add ./claude-code-themes
claude plugin install cabin-window@claude-code-themes
```

A plugin installed from a local folder is read from that folder, so after a `git pull` or an edit, run `/reload-plugins` in Claude Code to pick up the change.

## Setting up

### 1. Set your location

So the weather and the sun are yours:

```
/plugin configure cabin-window@claude-code-themes
```

Set **weatherLocation** to your town, like `Bozeman, Montana`, or to coordinates like `45.68,-111.04`. The part after the comma picks among towns with the same name. You can set the other [options](#options) here too.

The same settings live in `~/.claude/settings.json`, if you'd rather edit them there:

```json
{
  "pluginConfigs": {
    "cabin-window@claude-code-themes": {
      "options": {
        "weatherLocation": "Bozeman, Montana",
        "temperatureUnit": "F",
        "title": "CABIN"
      }
    }
  }
}
```

### 2. Pick the color theme (optional)

Each theme comes with a terminal color theme named for its place: **Cabin** for the cabin, **Chicago** for the city, **Space Station** for the station, **Halcyon** for the neon city, **Train** for the train, **Campfire** for the campfire. Open `/theme` and pick it once; with several themes installed, picking one in `/theme` is how you switch between them. Its colors follow the season by themselves: the plugin rewrites it at the start of a session when the season has turned (December, March, June and September), so there is nothing to switch. The file lives in `~/.claude/themes/` (`cabin.json`, `chicago.json`); a theme only appears in `/theme` after its plugin has started once.

### 3. Make it yours (optional)

Set **title** to put your own name in big pixel letters across the welcome card.

## Using it

| To | Do |
| --- | --- |
| See the welcome card again | `/welcome` |
| Pick up changes after an edit or a `git pull` | `/reload-plugins` |
| Change your location, units or title | `/plugin configure cabin-window@claude-code-themes` |
| Preview any weather or time of day | set the `weather` or `timeOfDay` option, then set it back to `auto` |
| Pin a season | set the `season` option |
| Switch color themes | `/theme` |
| Hold the animation still | turn on reduced motion in Claude Code's settings |

## Options

| Option | What it does | Default |
| --- | --- | --- |
| `weatherLocation` | Your town, like `Bozeman, Montana`, or `lat,lon`. Empty turns the weather off, and the time of day falls back to your clock. | empty |
| `temperatureUnit` | `F` or `C` | `F` |
| `title` | The big pixel letters on the welcome card. A to Z, spaces and hyphens. | `CABIN` |
| `season` | `auto` follows the calendar. Pick `winter`, `spring`, `summer` or `autumn` to pin the view and its color theme to one. | `auto` |
| `weather` | `auto` shows the real weather. Pick any condition to preview it: `clear`, `partly`, `overcast`, `drizzle`, `rain`, `heavy-rain`, `freezing-rain`, `sleet`, `hail`, `snow`, `heavy-snow`, `blizzard`, `blowing-snow`, `mix`, `thunderstorm`, `distant-storm`, `fog`, `mist`, `haze`, `smoke`, `dust`, `ash`, `windy`, `tornado`. | `auto` |
| `timeOfDay` | `auto` follows the sun. Pick `dawn`, `day`, `dusk` or `night` to preview it. | `auto` |

## Updating and uninstalling

Update the marketplace and the theme:

```sh
claude plugin marketplace update claude-code-themes
claude plugin update cabin-window@claude-code-themes
```

Remove a theme, and the marketplace if you're done with it:

```sh
claude plugin uninstall cabin-window@claude-code-themes
claude plugin marketplace remove claude-code-themes
```

If you were using its color theme, pick another in `/theme` first; you can then delete its file from `~/.claude/themes/`.

## Troubleshooting

**Nothing draws above the prompt.** The view needs about 10 free rows and steps aside on short terminals. Make the window taller, and check the plugin is enabled with `claude plugin list`.

**The welcome card has no picture, only the info box.** The art needs at least 60 columns. Widen the terminal and run `/welcome`.

**The pixels have gaps or lines between them.** Your terminal is drawing block characters from your font. Use a terminal from the [requirements](#requirements), or turn on its built-in box-drawing option if it has one.

**The colors look flat or wrong.** Your terminal needs true color. Most modern terminals have it; inside tmux, add `set -ga terminal-overrides ",*:Tc"` to your tmux config.

**My changes (or a `git pull`) don't show.** Run `/reload-plugins`. Claude Code can keep using its cached copy until then.

**The weather says "set a weather location".** Set `weatherLocation`; see [Setting up](#setting-up).

**The weather says "no place called ...".** Add the state or country after a comma (`Springfield, Illinois`), or use coordinates.

**The weather looks wrong.** The view shows the latest observation from the nearest NWS station, which most stations post about once an hour, and refreshes every 15 minutes. Outside the US it shows Open-Meteo's current conditions.

**It says night when it's dusk (or the other way round).** The time of day comes from the sun's height at your `weatherLocation`, so make sure it is set to where you are. Without a location it follows your clock, with fixed hours for dawn and dusk.

## Privacy

With no location set, nothing leaves your machine. With one set:

- the place name goes to Open-Meteo's geocoder once, to find its coordinates;
- those coordinates go to the National Weather Service (`api.weather.gov`) to find the nearest station, and that station's latest observation is fetched every 15 minutes. Outside the US, Open-Meteo answers instead;
- the requests name the plugin and nothing about you. No accounts, no keys, no tracking.

The sun's position is worked out on your machine, and so is the campfire's whole sky: the stars, planets and Moon come from a catalog and almanac formulas built into the plugin, with nothing fetched.

## Roadmap

- **More cities** for the city theme: New York, Los Angeles, Seattle and others. Each is a data file in `plugins/city-window/hooks/cities/`.
- **Wrigleyville**: the marquee, the ivy changing with the seasons, the rooftops and the Red Line at Addison.
- **Lighthouse** on a rocky coast, its beam sweeping the night.
- **Japanese garden**: sakura in spring, maples in autumn, a koi pond, snow on a stone lantern.

## Development

```
.claude-plugin/marketplace.json   the list of themes
shared/                           the engine every theme shares (seasons, sun, weather, the welcome card)
plugins/<theme>/                  each theme, a Claude Code plugin
docs/<theme>.md                   each theme's docs
assets/<theme>/                   each theme's preview images and gallery
tools/                            preview and gallery renderers
```

Plugins can't load code from outside their own folder, so each carries a copy of `shared/` in `hooks/shared/`. Edit `shared/` at the root, never a copy, then run `tools/sync-shared.sh`; `tools/sync-shared.sh --check` fails if any copy has drifted.

Check and test a theme:

```sh
claude plugin validate plugins/cabin-window
claude plugin test plugins/cabin-window
```

To try your changes live, install from your clone (see [From a local clone](#from-a-local-clone)) and run `/reload-plugins` after each edit.

`tools/preview.sh` redraws the preview images from the plugins' own drawing code, the way a terminal shows them; `tools/preview.sh --gallery` also redraws the full gallery of every weather at every light in every season. It needs Node 22.18 or newer and ImageMagick 7.

## License

MIT. See [LICENSE](LICENSE).

The campfire's star catalog and constellation figures come from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD-3-Clause, full text in [plugins/campfire-window/STARS-LICENSE](plugins/campfire-window/STARS-LICENSE)), whose stars are from the Yale Bright Star Catalogue; `tools/build-sky.py` rebuilds them.
