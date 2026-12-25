<div align="center">

<a href="https://claude-themes.slavetomints.com"><img src="assets/showcase/showcase.gif" alt="Every theme's welcome card in turn: a snowy cabin, Chicago at night, the space station at sunrise, the neon city Halcyon in the rain, a steam train on a viaduct, and a campfire under the Milky Way" width="100%"></a>

<!-- The demo: Claude Code running with a theme above the prompt. Record it with tools/demo.tape, then uncomment.
<img src="assets/demo.gif" alt="Claude Code in a terminal with the campfire theme's view animating above the prompt" width="100%">
-->

# claude-code-themes

**Pixel-art themes for [Claude Code](https://claude.com/claude-code) in your terminal that follow the real world:**<br>
**the season, where the sun is right now, and the weather outside your door.**

<sub>They draw above the prompt of the Claude Code CLI. They are not themes for the Claude desktop app.</sub>

[![Themes](https://img.shields.io/badge/themes-10-ff79c6?style=for-the-badge)](#the-themes)
[![Claude Code plugins](https://img.shields.io/badge/Claude%20Code-plugin%20marketplace-d97757?style=for-the-badge)](#install)
[![Site](https://img.shields.io/badge/site-claude--themes.slavetomints.com-ffa04a?style=for-the-badge)](https://claude-themes.slavetomints.com)
[![License](https://img.shields.io/github/license/Slavetomints/claude-code-themes?style=for-the-badge&color=6ee7a0)](LICENSE)

[![Live weather](https://img.shields.io/badge/weather-live%20from%20NWS-7fc4f0?style=flat-square)](#privacy)
[![24 weathers](https://img.shields.io/badge/weathers-24%2C%20each%20its%20own%20look-8ab8e0?style=flat-square)](#options)
[![Real sky](https://img.shields.io/badge/sky-real%20stars%2C%20moon%20%26%20ISS-9ab0e8?style=flat-square)](docs/campfire-window.md)
[![True color](https://img.shields.io/badge/pixels-true%20color-bd93f9?style=flat-square)](#requirements)
[![No keys](https://img.shields.io/badge/API%20keys-none-6ee7a0?style=flat-square)](#privacy)
[![No tracking](https://img.shields.io/badge/tracking-none-6ee7a0?style=flat-square)](#privacy)
[![Tests](https://img.shields.io/github/actions/workflow/status/Slavetomints/claude-code-themes/test.yml?branch=main&style=flat-square&label=tests)](https://github.com/Slavetomints/claude-code-themes/actions/workflows/test.yml)
[![Stars](https://img.shields.io/github/stars/Slavetomints/claude-code-themes?style=flat-square&color=ffd27a)](https://github.com/Slavetomints/claude-code-themes)
[![Last commit](https://img.shields.io/github/last-commit/Slavetomints/claude-code-themes?style=flat-square&color=e8b048)](https://github.com/Slavetomints/claude-code-themes/commits/main)

[**The themes**](#the-themes) · [**Install**](#install) · [**What they do**](#what-every-theme-does) · [**Set up**](#setting-up) · [**Options**](#options) · [**Site**](https://claude-themes.slavetomints.com)

</div>

---

## Quick start

```sh
claude plugin marketplace add Slavetomints/claude-code-themes
claude plugin install campfire-window@slavetomints-themes
```

Then pick **Starlit Camp** in `/theme`, and set your town with `/plugin configure campfire-window@slavetomints-themes` so the weather and the sky are yours (set `temperatureUnit` to `C` there for Celsius). Swap in any theme below. Install as many as you like: `/theme` switches between them.

## Contents

- [The themes](#the-themes)
- [What every theme does](#what-every-theme-does)
- [Requirements](#requirements)
- [Compatibility](#compatibility)
- [Install](#install)
- [Setting up](#setting-up)
- [Using it](#using-it)
- [Options](#options)
- [Updating and uninstalling](#updating-and-uninstalling)
- [Troubleshooting](#troubleshooting)
- [Privacy](#privacy)
- [Roadmap](#roadmap)
- [Development](#development)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)
- [License](#license)

## The themes

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/cabin-window.md"><img src="assets/showcase/cabin-window.png" alt="The cabin's welcome card on a snowy night" width="100%"></a>
<h3>Cabin</h3>
<p>A window onto a lake in the woods, and a log cabin on the welcome card. Ducks in spring, a rowboat in summer, falling leaves in autumn, the lake frozen in winter, a candle on the sill at night.</p>
<p><code>cabin-window</code> · <a href="docs/cabin-window.md">docs</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/city-window.md"><img src="assets/showcase/city-window.png" alt="Chicago's skyline at night" width="100%"></a>
<h3>Chicago</h3>
<p>The skyline from a high-rise: Willis Tower, the Hancock, Trump Tower and Marina City, the L on its tracks, Lake Michigan icing over, Navy Pier's wheel and its summer fireworks. Ten more cities too, from New York to Sydney.</p>
<p><code>city-window</code> · <a href="docs/city-window.md">docs</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/space-window.md"><img src="assets/showcase/space-window.png" alt="The ISS over the Earth at sunrise" width="100%"></a>
<h3>Space Station</h3>
<p>The Earth from the cupola, wherever the <b>real ISS</b> is right now: a sunrise every 45 minutes, city lights and lightning on the night side, the aurora as bright as tonight's K index, your own weather when it passes over you.</p>
<p><code>space-window</code> · <a href="docs/space-window.md">docs</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/neon-window.md"><img src="assets/showcase/neon-window.png" alt="Halcyon, a neon megacity in the rain" width="100%"></a>
<h3>Halcyon</h3>
<p>An invented neon megacity from a high floor: stacked signs, holo-billboards, flying cars and searchlights in the smog, and on the card a megastructure, a holographic jellyfish and an airship over the water.</p>
<p><code>neon-window</code> · <a href="docs/neon-window.md">docs</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/train-window.md"><img src="assets/showcase/train-window.png" alt="A steam train crossing a stone viaduct at dusk" width="100%"></a>
<h3>Train</h3>
<p>A steam train's carriage window with rolling country sliding past in layers: patchwork hills, forests, stone villages, river bridges, stations and cobblestone tunnels. A locomotive crossing a viaduct on the card.</p>
<p><code>train-window</code> · <a href="docs/train-window.md">docs</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/campfire-window.md"><img src="assets/showcase/campfire-window.png" alt="A campfire under the Milky Way" width="100%"></a>
<h3>Starlit Camp</h3>
<p>A camp under the <b>real night sky</b>: 1,600 stars, the planets and the Moon at its true phase exactly where they stand over you, the Milky Way, shooting stars by the dozen on meteor shower nights. The fire sputters in the rain.</p>
<p><code>campfire-window</code> · <a href="docs/campfire-window.md">docs</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/christmas-window.md"><img src="assets/showcase/christmas-window.png" alt="A living room on Christmas Eve" width="100%"></a>
<h3>Christmas</h3>
<p>A living room on Christmas Eve: a tree with twinkling lights, a fire under a mantel of stockings, milk and cookies, and a window onto your real weather. The night unfolds by your own clock, with Santa on the roof at midnight. It takes over on December 24 and 25.</p>
<p><code>christmas-window</code> · <a href="docs/christmas-window.md">docs</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/newyear-window.md"><img src="assets/showcase/newyear-window.png" alt="A city skyline under fireworks at midnight" width="100%"></a>
<h3>New Year</h3>
<p>A city skyline at night: lit towers under the stars, a window onto your real weather, and a countdown to midnight by your own clock. The last minute counts down, then fireworks fill the sky over the new year. It takes over on New Year's Eve and New Year's Day.</p>
<p><code>newyear-window</code> · <a href="docs/newyear-window.md">docs</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/lighthouse-window.md"><img src="assets/showcase/lighthouse-window.png" alt="A lighthouse on a rocky coast, the beam sweeping the night" width="100%"></a>
<h3>Lighthouse</h3>
<p>A lighthouse on a rocky coast: a banded tower on the headland, the sea rolling to the horizon, and the moon glittering on the swell. The surf builds with the real wind and crashes on the rocks in a storm, fog rolls in off the water, and at night the beam sweeps the sky.</p>
<p><code>lighthouse-window</code> · <a href="docs/lighthouse-window.md">docs</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/garden-window.md"><img src="assets/showcase/garden-window.png" alt="A Japanese garden with cherry blossom over a koi pond" width="100%"></a>
<h3>Garden</h3>
<p>A Japanese garden through the seasons: a maple that blossoms pink in spring, greens in summer, reddens in autumn and stands bare under snow in winter, a koi pond that ripples in the rain, a stone lantern lit at night, and an arched red bridge.</p>
<p><code>garden-window</code> · <a href="docs/garden-window.md">docs</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/wrigleyville-window.md"><img src="assets/showcase/wrigleyville-window.png" alt="The view from a box at Wrigley Field: the ivy, the scoreboard and the bleachers" width="100%"></a>
<h3>Wrigleyville</h3>
<p>A box at Wrigley Field: the ivy on the outfield wall turning with the seasons, the old green scoreboard, the video boards, the bleachers and the rooftops across Waveland. A game is on from April to September, with the lights on at night and the tarp out in a rain delay; the welcome card is the red marquee at Clark and Addison.</p>
<p><code>wrigleyville-window</code> · <a href="docs/wrigleyville-window.md">docs</a></p>
</td>
<td width="50%" valign="top">
<a href="docs/workstation-window.md"><img src="assets/showcase/workstation-window.png" alt="A desk by a rainy window at night, a beige CRT glowing green text over the keyboard" width="100%"></a>
<h3>Workstation</h3>
<p>A desk by a window, in your pick of two: a beige tower and a CRT glowing green text, or a power user's three monitors of code, RGB tower and mechanical keyboard. The screens type and scroll, the window shows your real weather with rain beading on the glass, and at night the room goes dark but for the screens and the lamp.</p>
<p><code>workstation-window</code> · <a href="docs/workstation-window.md">docs</a></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/diner-window.md"><img src="assets/showcase/diner-window.png" alt="A diner at night in the rain, its pink neon sign backwards in the window over a booth" width="100%"></a>
<h3>Diner</h3>
<p>A booth by the window of an all-night diner, its neon sign backwards in the glass. Coffee and a slice of the season's pie on the table, a waitress walking the counter, traffic going by in your real weather with the neon smeared across the wet road, and at night the room dark but for the sign, the kitchen and the lamps.</p>
<p><code>diner-window</code> · <a href="docs/diner-window.md">docs</a></p>
</td>
<td width="50%" valign="top"></td>
</tr>
</table>

On the way: more cities. See the [roadmap](#roadmap).

## What every theme does

<table>
<tr>
<td width="33%" valign="top"><b>A living view</b><br>A window onto the theme's world above your prompt, in true-color pixel art, animating while you work.</td>
<td width="33%" valign="top"><b>A welcome card</b><br>Big art with your own title across the sky, plus the time, weather, repo and branch, model, session cost and rate limits. <code>/welcome</code> brings it back.</td>
<td width="33%" valign="top"><b>Real weather</b><br>From the National Weather Service (Open-Meteo outside the US), every 15 minutes. It only storms on screen when it's storming outside.</td>
</tr>
<tr>
<td valign="top"><b>The real sun</b><br>Dawn, day, dusk and night from the sun's actual height where you are. Stars come out, lights come on.</td>
<td valign="top"><b>The four seasons</b><br>From the calendar for your hemisphere: south of the equator, January is summer.</td>
<td valign="top"><b>A color theme</b><br>A terminal color theme for each place, its colors turning with the season. <code>/theme</code> switches between themes.</td>
</tr>
</table>

Every weather NWS can report has a look of its own: rain on the glass, snow piling in the corners, hail under a green sky, lightning bolts, fog that swallows the distance, smoke that turns the sun red, a funnel cloud on the horizon.

<div align="center">
<img src="assets/cabin-window/weather.png" alt="Every weather at the cabin on one sheet" width="100%">
</div>

## Requirements

- **Claude Code** 2.1 or newer, with plugin support (`claude --version` to check).
- **A terminal with true color** (24-bit color) that **draws block characters itself** rather than from your font, so the pixels tile without gaps. Alacritty, kitty, WezTerm, Ghostty, foot and iTerm2 all do. The art uses half blocks, quarter blocks and quadrants (`▀ ▂ ▆ ▌ ▖ ▗ ▘ ▝ ▚ ▞`) at two by four pixels per cell.
- **Room to draw:** at least 60 columns for the welcome card's art, and about 10 free rows above the prompt for the view (it shrinks to 7 rows, and steps aside on very short terminals).
- **Optional, for weather:** a town name or coordinates. Without one, the themes still follow the clock and the calendar.

## Compatibility

| Where | Status |
| --- | --- |
| Arch Linux, Alacritty (under Hyprland) | tested, works |
| Other Linux terminals listed under [Requirements](#requirements) | should work, untested |
| macOS (iTerm2, kitty, WezTerm, Ghostty) | untested |
| macOS Terminal.app | untested |
| Windows Terminal | untested |
| WSL | untested |
| The VS Code terminal | untested |
| The Claude desktop app's Code tab | untested |

If you try one, a [terminal report](https://github.com/Slavetomints/claude-code-themes/issues/new/choose) with a screenshot fills in this table.

## Install

### From GitHub (recommended)

Add the marketplace once, then install any theme. In your shell:

```sh
claude plugin marketplace add Slavetomints/claude-code-themes
claude plugin install campfire-window@slavetomints-themes
```

Or inside Claude Code:

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install campfire-window@slavetomints-themes
```

| Theme | Plugin | Pick in `/theme` |
| --- | --- | --- |
| Cabin | `cabin-window@slavetomints-themes` | **Cabin** |
| Chicago | `city-window@slavetomints-themes` | **Chicago** |
| New York | `city-window@slavetomints-themes`, city `new-york` | **New York** |
| London | `city-window@slavetomints-themes`, city `london` | **London** |
| Tokyo | `city-window@slavetomints-themes`, city `tokyo` | **Tokyo** |
| Paris | `city-window@slavetomints-themes`, city `paris` | **Paris** |
| Toronto | `city-window@slavetomints-themes`, city `toronto` | **Toronto** |
| Hong Kong | `city-window@slavetomints-themes`, city `hong-kong` | **Hong Kong** |
| Los Angeles | `city-window@slavetomints-themes`, city `los-angeles` | **Los Angeles** |
| Seattle | `city-window@slavetomints-themes`, city `seattle` | **Seattle** |
| San Francisco | `city-window@slavetomints-themes`, city `san-francisco` | **San Francisco** |
| Sydney | `city-window@slavetomints-themes`, city `sydney` | **Sydney** |
| Space Station | `space-window@slavetomints-themes` | **Space Station** |
| Halcyon | `neon-window@slavetomints-themes` | **Halcyon** |
| Train | `train-window@slavetomints-themes` | **Train** |
| Starlit Camp | `campfire-window@slavetomints-themes` | **Starlit Camp** |
| Christmas | `christmas-window@slavetomints-themes` | **Christmas** |
| New Year | `newyear-window@slavetomints-themes` | **New Year** |
| Lighthouse | `lighthouse-window@slavetomints-themes` | **Lighthouse** |
| Garden | `garden-window@slavetomints-themes` | **Garden** |
| Wrigleyville | `wrigleyville-window@slavetomints-themes` | **Wrigleyville** |
| Workstation | `workstation-window@slavetomints-themes` | **Workstation** |
| Diner | `diner-window@slavetomints-themes` | **Diner** |

Want them all?

```sh
claude plugin marketplace add Slavetomints/claude-code-themes && for t in cabin-window city-window space-window neon-window train-window campfire-window christmas-window newyear-window lighthouse-window garden-window wrigleyville-window workstation-window diner-window; do claude plugin install $t@slavetomints-themes; done
```

In PowerShell:

```powershell
claude plugin marketplace add Slavetomints/claude-code-themes; foreach ($t in 'cabin-window','city-window','space-window','neon-window','train-window','campfire-window','christmas-window','newyear-window','lighthouse-window','garden-window','wrigleyville-window','workstation-window','diner-window') { claude plugin install "$t@slavetomints-themes" }
```

A theme starts drawing in your next session, or right away after `/reload-plugins`.

### From a local clone

Useful if you want to change things or follow the latest work:

```sh
git clone https://github.com/Slavetomints/claude-code-themes.git
claude plugin marketplace add ./claude-code-themes
claude plugin install campfire-window@slavetomints-themes
```

A plugin installed from a local folder is read from that folder, so after a `git pull` or an edit, run `/reload-plugins` in Claude Code to pick up the change.

## Setting up

### 1. Set your location

So the weather, the sun (and the campfire's stars) are yours:

```text
/plugin configure campfire-window@slavetomints-themes
```

Set **weatherLocation** to your town, like `Bozeman, Montana`, or to coordinates like `45.68,-111.04`. The part after the comma picks among towns with the same name. You can set the other [options](#options) here too. Set `weatherLocation`, `title` and `temperatureUnit` once, on any theme: the other themes in the collection use them too, unless one sets its own (so one theme can keep a different title).

The same settings live in `~/.claude/settings.json`, if you'd rather edit them there:

```json
{
  "pluginConfigs": {
    "campfire-window@slavetomints-themes": {
      "options": {
        "weatherLocation": "Bozeman, Montana",
        "temperatureUnit": "F",
        "title": "STARLIT CAMP"
      }
    }
  }
}
```

### 2. Pick the color theme

Open `/theme` and pick the theme's color theme: **Cabin**, **Chicago**, **Space Station**, **Halcyon**, **Train** or **Starlit Camp**. With several themes installed, this is also how you switch between them: each theme draws only while its own color theme is picked (pick a color theme from outside the collection and one of them still draws).

Its colors follow the season by themselves: the plugin rewrites it at the start of a session when the season has turned, so there is nothing to switch. The files live in `~/.claude/themes/`, and a theme appears in `/theme` once its plugin has started.

### 3. Make it yours

Set **title** to put your own name in big pixel letters across the welcome card.

## Using it

| To | Do |
| --- | --- |
| See the welcome card again | `/welcome` |
| Switch themes | `/theme` |
| Pick up changes after an edit or a `git pull` | `/reload-plugins` |
| Change your location, units or title | `/plugin configure <theme>@slavetomints-themes` |
| Preview any weather or time of day | set the `weather` or `timeOfDay` option, then set it back to `auto` |
| Pin a season | set the `season` option |
| Hold the animation still | turn on reduced motion in Claude Code's settings |

## Options

Every theme has these options, with a few exceptions: the Space Station has no `season` or `timeOfDay` (its light and its view come from the real station's orbit), the city has no `weatherLocation` (it shows its own city's weather and sun), and Christmas and New Year each add two of their own (below) and keep their own title.

| Option | What it does | Default |
| --- | --- | --- |
| `weatherLocation` | Your town, like `Bozeman, Montana`, or `lat,lon`. Empty turns the weather off, and the time of day falls back to your clock. | empty |
| `temperatureUnit` | `F` or `C` | `F` |
| `title` | The big pixel letters on the welcome card. A to Z, spaces and hyphens. | the theme's name (`CABIN`, `CHICAGO`, `ORBIT`, `HALCYON`, `ALL ABOARD`, `STARLIT CAMP`, `MERRY CHRISTMAS`) |
| `season` | `auto` follows the calendar. Pick `winter`, `spring`, `summer` or `autumn` to pin the view and its color theme to one. | `auto` |
| `weather` | `auto` shows the real weather. Pick any condition to preview it: `clear`, `partly`, `overcast`, `drizzle`, `rain`, `heavy-rain`, `freezing-rain`, `sleet`, `hail`, `snow`, `heavy-snow`, `blizzard`, `blowing-snow`, `mix`, `thunderstorm`, `distant-storm`, `fog`, `mist`, `haze`, `smoke`, `dust`, `ash`, `windy`, `tornado`. | `auto` |
| `timeOfDay` | `auto` follows the sun. Pick `dawn`, `day`, `dusk` or `night` to preview it. | `auto` |

The city and neon themes also have `city`: `chicago`, `new-york`, `los-angeles`, `seattle`, `san-francisco`, `london`, `paris`, `tokyo`, `hong-kong`, `toronto` or `sydney` for the city (there is no default, so pick one), `halcyon` for the neon city. The city also has `clock`: `place` (the default) shows the city's own local time on the welcome card, labeled "local time", with its own sun in the sky; `mine` shows your clock, with the city's sky on your hours.

Christmas has two more: `takeOver` (`on` by default) shows it on December 24 and 25 by your clock, instead of whichever theme is picked in `/theme`; set it to `off` to leave it to `/theme`. `scene` (`auto` by default) follows your clock through the night, and `eve`, `visit` or `morning` preview one moment of it.

New Year has the same two: `takeOver` (`on` by default) shows it on December 31 and January 1 by your clock; `scene` (`auto` by default) follows your clock from the quiet eve through the countdown to the fireworks, and `eve`, `countdown`, `midnight` or `after` preview one moment of it.

## Updating and uninstalling

Claude Code doesn't update this marketplace on its own: auto-update is off by default for third-party marketplaces like this one. To turn it on, run `/plugin`, go to the **Marketplaces** tab, select **slavetomints-themes** and turn auto-update on.

Or update by hand, the marketplace and then a theme:

```sh
claude plugin marketplace update slavetomints-themes
claude plugin update campfire-window@slavetomints-themes
```

Remove a theme, and the marketplace if you're done with it:

```sh
claude plugin uninstall campfire-window@slavetomints-themes
claude plugin marketplace remove slavetomints-themes
```

If you were using its color theme, pick another in `/theme` first; you can then delete its file from `~/.claude/themes/`.

## Troubleshooting

<details>
<summary><b>Nothing draws above the prompt.</b></summary>

The view needs about 10 free rows and steps aside on short terminals. Make the window taller, and check the plugin is enabled with `claude plugin list`. With several themes installed, only the one whose color theme is picked in `/theme` draws.
</details>

<details>
<summary><b>The welcome card has no picture, only the info box.</b></summary>

The art needs at least 60 columns. Widen the terminal and run `/welcome`.
</details>

<details>
<summary><b>The pixels have gaps or lines between them.</b></summary>

Your terminal is drawing block characters from your font. Use a terminal from the [requirements](#requirements), or turn on its built-in box-drawing option if it has one.
</details>

<details>
<summary><b>The colors look flat or wrong.</b></summary>

Your terminal needs true color. Most modern terminals have it; inside tmux, add `set -ga terminal-overrides ",*:Tc"` to your tmux config.
</details>

<details>
<summary><b>I switched a theme on and now nothing draws in a session that was already open.</b></summary>

A session only has the plugins that were on when it started. Run `/reload-plugins` there, and it loads the new one.
</details>

<details>
<summary><b>My changes (or a <code>git pull</code>) don't show.</b></summary>

Run `/reload-plugins`. Claude Code can keep using its cached copy until then.
</details>

<details>
<summary><b>The weather says "set a weather location" or "no place called ...".</b></summary>

Set `weatherLocation` (see [Setting up](#setting-up)). If the town isn't found, add the state or country after a comma (`Springfield, Illinois`, `Portland, ME`, `Paris, FR`), or use coordinates.
</details>

<details>
<summary><b>The weather looks wrong.</b></summary>

The view shows the latest observation from the nearest NWS station, which most stations post about once an hour, and refreshes every 15 minutes. Outside the US it shows Open-Meteo's current conditions.
</details>

<details>
<summary><b>It says night when it's dusk (or the other way round).</b></summary>

The time of day comes from the sun's height at your `weatherLocation`, so make sure it is set to where you are. Without a location it follows your clock, with fixed hours for dawn and dusk.
</details>

## Privacy

No accounts, no keys, no analytics, no tracking. The sun's position is worked out on your machine, and so is the campfire's whole sky: its stars, planets and Moon come from a catalog and almanac formulas built into the plugin.

What does leave your machine, host by host:

| Host | Which themes | What is sent | When |
| --- | --- | --- | --- |
| `geocoding-api.open-meteo.com` | all, with a location set | the place name you typed | each time the weather refreshes (skipped if you give coordinates) |
| `api.weather.gov` | all, with a location set; the city and Wrigleyville always | the place's coordinates (the city's or Wrigley Field's own, for those), then the forecast office and grid square they fall in, then the nearest station's id | the station lookup once per location (remembered across sessions), then the station's latest observation every 15 minutes |
| `api.open-meteo.com` | all, with a location set; the city and Wrigleyville always | the place's coordinates | every 15 minutes outside the US, and in the US when the station didn't report a temperature |
| `api.wheretheiss.at` | Space Station | nothing but the request | every minute, **with or without a location** |
| `api.open-meteo.com` | Space Station | the coordinates of the point under the ISS (never yours) | every 5 minutes, **with or without a location** |
| `services.swpc.noaa.gov` | Space Station | nothing but the request | every 30 minutes, **with or without a location** |

- With no location set on any theme, the cabin, Halcyon, the train, the campfire, Christmas, New Year, the Lighthouse, the Garden, the Workstation and the Diner send nothing at all. The Space Station, the city and Wrigleyville still do: the station asks where the ISS is and the weather under it, the city asks the weather services about its own city, and Wrigleyville about Wrigley Field (their coordinates, never yours). A location set on one theme applies to every installed theme except the city and Wrigleyville.
- Every installed theme keeps its own weather up to date, including while another theme is the one showing in `/theme`. Uninstall or disable themes you don't use to stop their requests.
- The site's Space Station playground asks `api.wheretheiss.at` and `api.open-meteo.com` the same from your browser while its weather is set to Live; no other page on the site makes a third-party request.
- Every request a theme makes, to each host above, carries a User-Agent naming this project (`claude-code-themes (a Claude Code plugin)`). The site playground's requests come from your browser, with its own User-Agent. Nothing about you is in any request beyond the place you chose.

## Roadmap

Shipped since this list started: the **Lighthouse**, the **Japanese garden**, **Wrigleyville**, the **Workstation**, the **Diner**, and ten more cities for the city theme (New York, London, Tokyo, Paris, Toronto, Hong Kong, Los Angeles, Seattle, San Francisco and Sydney).

Still ahead:

- **Even more cities** for the city theme. Each is a data file in `plugins/city-window/hooks/cities/`; [the add-a-city guide](docs/development/add-a-city.md) walks through adding one.
- More theme ideas live in the [issues](https://github.com/Slavetomints/claude-code-themes/issues); open one or vote one up.

## Development

<details>
<summary><b>How the repo is laid out, and how to work on it</b></summary>

```text
.claude-plugin/marketplace.json   the list of themes
shared/                           the engine every theme shares (seasons, sun, weather, the welcome card)
plugins/<theme>/                  each theme, a Claude Code plugin
docs/<theme>.md                   each theme's docs
assets/<theme>/                   each theme's preview images and gallery
assets/showcase/                  the animated showcase and the gallery above
site/                             the promo site (Jekyll), published by .github/workflows/site.yml
tools/                            preview, gallery and showcase renderers
```

Plugins can't load code from outside their own folder, so each carries a copy of `shared/` in `hooks/shared/`. Edit `shared/` at the root, never a copy, then run `tools/sync-shared.sh`; `tools/sync-shared.sh --check` fails if any copy has drifted.

Check and test a theme:

```sh
claude plugin validate plugins/cabin-window
claude plugin test plugins/cabin-window
```

To try your changes live, install from your clone (see [From a local clone](#from-a-local-clone)) and run `/reload-plugins` after each edit.

The renderers draw from the plugins' own drawing code, the way a terminal shows it. They need Node 22.18 or newer and ImageMagick 7.

- `tools/preview.sh` redraws every theme's preview images; `--gallery` also redraws the cabin's full gallery of every weather at every light in every season.
- `tools/site-heroes.sh` redraws the animated showcase, the gallery above and the site's rotating hero.
- `tools/build-sky.py` rebuilds the campfire's star catalog.

The site runs locally with `cd site && bundle install && bundle exec jekyll serve --port 4000`.
</details>

## License

MIT. See [LICENSE](LICENSE).

The campfire's star catalog and constellation figures come from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD-3-Clause, full text in [plugins/campfire-window/STARS-LICENSE](plugins/campfire-window/STARS-LICENSE)), whose stars are from the Yale Bright Star Catalogue.

<div align="center">
<br>
<sub>Made by <a href="https://slavetomints.com">Slavetomints</a>. Go touch grass, or at least watch it grow above your prompt.</sub>
</div>
