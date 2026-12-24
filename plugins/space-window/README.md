# Space Station

A space station's cupola above your Claude Code prompt in the terminal, looking down at the Earth wherever the real International Space Station is right now, and the station itself on the welcome card.

The view follows the station, not your calendar: a sunrise or sunset sweeps past about every 45 minutes, city lights and lightning show on the night side, and the aurora glows as brightly as NOAA's planetary K index says it is tonight. When the station passes over your town, the clouds below are your own weather. This theme has no `season` or `timeOfDay` option, because its light comes from the orbit.

![The International Space Station over the Earth at sunrise](https://claude-themes.slavetomints.com/assets/img/rotate-space-window.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install space-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```text
/plugin install space-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Space Station** in `/theme`, and set your town with `/plugin configure space-window@slavetomints-themes` so the clouds below are yours when the station passes over.

**Network:** `api.wheretheiss.at` every minute, `api.open-meteo.com` every 5 minutes for the weather under the station (its coordinates, not yours) and `services.swpc.noaa.gov` every 30 minutes, with or without a location; also `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com` when you set a weather location. No accounts, keys or tracking.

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

**Files.** It reads its own `palettes/` folder, and it writes one file: `~/.claude/themes/space-station.json`, its terminal color theme for the season, which Claude Code's `/theme` reads. That file is a setting for how Claude Code looks; the theme rewrites it only when its contents change (a new season), and writes nothing else.

**Storage.** It keeps the latest weather and the nearest weather station in Claude Code's plugin storage on your machine, each replaced on the next refresh.

**Network.** Every request goes to a fixed `https` host listed in `network.hosts` in its `plugin.json`, carries the User-Agent `claude-code-themes (a Claude Code plugin)` and nothing that identifies you:

- Only if you set a weather location: `geocoding-api.open-meteo.com` gets the place name, to find its coordinates (skipped when you give latitude and longitude). `api.weather.gov` and `api.open-meteo.com` get those coordinates, for the weather, at the start of a session and every 15 minutes. From `api.weather.gov` it asks for the nearest station, then follows the station link the response gives (also on `api.weather.gov`) for its latest observation. With no location set, it sends nothing to these.
- With or without a location: `api.wheretheiss.at` every minute, for where the ISS is (it sends nothing); `services.swpc.noaa.gov` every 30 minutes, for the aurora's Kp index (it sends nothing); and `api.open-meteo.com` every 5 minutes, with the coordinates of the point under the ISS (never yours), for the clouds below it.

No accounts, keys, analytics or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/space-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#space-window).
