# Starlit Camp

A camp under the real night sky above your Claude Code prompt in the terminal: the whole horizon around the camp, with a tent and a fire, and on the welcome card a clearing in the mountains with the constellations traced across the sky.

The sky is the real one for your location and the current minute: about 1,600 stars, the planets, the Moon at its true phase, the Milky Way on dark nights and meteor showers on their peak nights, all worked out on your machine. The **season** changes the land, the **time of day** follows the sun, and the **weather** from the National Weather Service hides the stars behind cloud and makes the fire sputter in the rain.

![A campfire under the Milky Way](https://claude-themes.slavetomints.com/assets/img/rotate-campfire-window.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install campfire-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```text
/plugin install campfire-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Starlit Camp** in `/theme`, and set your town with `/plugin configure campfire-window@slavetomints-themes` so the weather and the sun are yours.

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

**Files.** It reads its own `palettes/` folder, and it writes one file: `~/.claude/themes/campfire.json`, its terminal color theme for the season, which Claude Code's `/theme` reads. That file is a setting for how Claude Code looks; the theme rewrites it only when its contents change (a new season), and writes nothing else.

**Storage.** It keeps the latest weather and the nearest weather station in Claude Code's plugin storage on your machine, each replaced on the next refresh.

**Network.** Every request goes to a fixed `https` host listed in `network.hosts` in its `plugin.json`, carries the User-Agent `claude-code-themes (a Claude Code plugin)` and nothing that identifies you:

- Only if you set a weather location: `geocoding-api.open-meteo.com` gets the place name, to find its coordinates (skipped when you give latitude and longitude). `api.weather.gov` and `api.open-meteo.com` get those coordinates, for the weather, at the start of a session and every 15 minutes. From `api.weather.gov` it asks for the nearest station, then follows the station link the response gives (also on `api.weather.gov`) for its latest observation. With no location set, it sends nothing.

No accounts, keys, analytics or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/campfire-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#campfire-window).

The star catalog comes from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD-3-Clause); its license is in [STARS-LICENSE](STARS-LICENSE).
