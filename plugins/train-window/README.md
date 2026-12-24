# Train Window

A steam train's carriage window above your Claude Code prompt in the terminal, with rolling country sliding past in layers: patchwork hills, forests, stone villages, river bridges, stations and cobblestone tunnels. The welcome card shows a steam locomotive pulling its coaches across a stone viaduct.

The **season** comes from the calendar, from blossom in spring to snow on everything in winter. The **time of day** comes from the sun's real height, so cottage windows glow after dark. The **weather** is the National Weather Service's latest report for your town, as it looks from a moving train: rain streaks backwards across the glass and snow flies past sideways.

![A steam train crossing a stone viaduct at dusk](https://claude-themes.slavetomints.com/assets/img/rotate-train-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install train-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install train-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Train** in `/theme`, and set your town with `/plugin configure train-window@slavetomints-themes` so the weather and the sun are yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/train.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/train-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#train-window).
