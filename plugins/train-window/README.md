# Train Window

A steam train's carriage window above your Claude Code prompt in the terminal, with rolling country sliding past in layers: patchwork hills, forests, stone villages, river bridges, stations and cobblestone tunnels. The welcome card shows a steam locomotive pulling its coaches across a stone viaduct.

The **season** comes from the calendar, from blossom in spring to snow on everything in winter. The **time of day** comes from the sun's real height, so cottage windows glow after dark. The **weather** is the National Weather Service's latest report for your town, as it looks from a moving train: rain streaks backwards across the glass and snow flies past sideways.

![A steam train crossing a stone viaduct at dusk](https://claude-themes.slavetomints.com/assets/img/rotate-train-window.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install train-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```text
/plugin install train-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Train** in `/theme`, and set your town with `/plugin configure train-window@slavetomints-themes` so the weather and the sun are yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

## What it runs, reads, writes and sends

Everything this theme does outside drawing, so you can check it.

**Hooks.** It registers these, and nothing else:

- `session.start`: registers the `/welcome` command, reads Claude Code's version, model, settings and your `HOME` folder, places the welcome card, and starts its timers. The session itself goes on unchanged.
- `command.run`, only for `/welcome`: places a fresh welcome card and answers "Welcome card below." Every other command passes through untouched, and so does `/welcome` when another theme is showing.
- `turn.step`: reads the effort level of each request, for the info box. The request goes on unchanged.
- `turn.complete`: after each answer, reads the session's cost and limits and the repository's status again, for the info box. The answer goes on unchanged.
- `ui.render`, only for its own welcome cards (`Placed`) and the row above the prompt (`AbovePrompt`): reads Claude Code's settings to see whether this theme is the one showing and whether reduced motion is on, then draws the card and the view. It draws nothing else, and never touches a permission prompt, a question or any other part of the screen.

**Programs.** Two, both fixed commands with a 5-second limit, whose output stays on your machine:

- `date +%z`, for your time zone, so the sun and the clock are yours.
- `git status --porcelain=v1 --branch`, in the current repository, for the branch and changed files in the info box.

**Files.** It reads its own `palettes/` folder, and it writes one file: `~/.claude/themes/train.json`, its terminal color theme for the season, which Claude Code's `/theme` reads. That file is a setting for how Claude Code looks; the theme rewrites it only when its contents change (a new season), and writes nothing else.

**Storage.** It keeps the latest weather and the nearest weather station in Claude Code's plugin storage on your machine, each replaced on the next refresh.

**Network.** Every request goes to a fixed `https` host listed in `network.hosts` in its `plugin.json`, carries the User-Agent `claude-code-themes (a Claude Code plugin)` and nothing that identifies you:

- Only if you set a weather location: `geocoding-api.open-meteo.com` gets the place name, to find its coordinates (skipped when you give latitude and longitude). `api.weather.gov` and `api.open-meteo.com` get those coordinates, for the weather, at the start of a session and every 15 minutes. From `api.weather.gov` it asks for the nearest station, then follows the station link the response gives (also on `api.weather.gov`) for its latest observation. With no location set, it sends nothing.

No accounts, keys, analytics or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/train-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#train-window).
