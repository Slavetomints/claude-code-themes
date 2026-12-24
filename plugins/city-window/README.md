# City Skyline

A high-rise window above your Claude Code prompt in the terminal, looking out at a city skyline, and the whole skyline on the welcome card. Chicago is the first city: Willis Tower, the Hancock, Trump Tower and Marina City, the L on its elevated tracks, Lake Michigan and the Navy Pier wheel.

The city runs on its own clock and sky: the **time of day** follows the sun's real height over the city, so windows light up and beacons blink after dark there, the welcome card shows the city's own local time (labeled "local time"; set `clock` to `mine` for yours), and the **weather** is the city's own, from the National Weather Service, with low cloud swallowing the towers on gloomy days. The **season** comes from the calendar: the lake ices over in winter and sailboats come out in summer. The color theme in `/theme` is named for the city.

![Chicago's skyline at night on the welcome card](https://claude-themes.slavetomints.com/assets/img/rotate-city-window.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install city-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```text
/plugin install city-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Chicago** in `/theme`. There's no location to set: the city shows its own weather and time.

**Network:** `api.weather.gov` and `api.open-meteo.com`, every 15 minutes, with the city's own coordinates (never yours), whether or not you've set a location anywhere. No accounts, keys or tracking.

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

**Files.** It reads its own `palettes/` folder, and it writes one file: `~/.claude/themes/<city>.json` (named for the city you picked, like `chicago.json`), its terminal color theme for the season, which Claude Code's `/theme` reads. That file is a setting for how Claude Code looks; the theme rewrites it only when its contents change (a new season), and writes nothing else.

**Storage.** It keeps the latest weather and the nearest weather station in Claude Code's plugin storage on your machine, each replaced on the next refresh.

**Network.** Every request goes to a fixed `https` host listed in `network.hosts` in its `plugin.json`, carries the User-Agent `claude-code-themes (a Claude Code plugin)` and nothing that identifies you:

- `api.weather.gov` and `api.open-meteo.com`: the weather at the city you picked (its own coordinates, never yours), at the start of a session and every 15 minutes. From `api.weather.gov` it asks for that point's nearest station, then follows the station link the response gives (also on `api.weather.gov`) for its latest observation.

No accounts, keys, analytics or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/city-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#city-window).
