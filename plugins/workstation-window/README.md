# Workstation

A desk by a window above your Claude Code prompt in the terminal, and the whole corner of the room on the welcome card. Pick the desk with the `style` option. `retro` is a beige tower and a CRT glowing green text, with manuals and floppies stacked beside it, a banker's lamp and a cork board of notes on the striped wallpaper. `modern` is a power user's setup: three monitors of code on one arm (one turned portrait), an RGB tower, a mechanical keyboard lit key by key on a big desk mat, headphones on a stand and bias lighting on the wall.

The screens are always working. The shell types its commands a letter at a time and prints their output, the editors fill with code, the load graph moves along, and the drive light flickers. The window beside the desk shows your real weather: rain beading and trickling down the glass, snow piling up along its bottom, fog outside, lightning lighting the room. The tree across the street follows the season, and in October a pumpkin sits on the desk, in December a little tree. At night the room goes dark but for the screens and the lamp; a gray, stormy day dims it too.

Pick **Workstation** in `/theme`, set your town for the weather, and the desk is yours.

![The retro desk at night, the CRT lighting the keyboard](https://claude-themes.slavetomints.com/assets/img/rotate-workstation-window.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install workstation-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```text
/plugin install workstation-window --marketplace Slavetomints/claude-code-themes
```

Set your town once on any theme with `/plugin configure`, so the weather out the window is yours, and set `style` to `modern` there for the power user's desk.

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

**Files.** It reads its own `palettes/` folder, and it writes one file: `~/.claude/themes/workstation.json`, its terminal color theme for the season, which Claude Code's `/theme` reads. That file is a setting for how Claude Code looks; the theme rewrites it only when its contents change (a new season), and writes nothing else.

**Storage.** It keeps the latest weather and the nearest weather station in Claude Code's plugin storage on your machine, each replaced on the next refresh.

**Network.** Every request goes to a fixed `https` host listed in `network.hosts` in its `plugin.json`, carries the User-Agent `claude-code-themes (a Claude Code plugin)` and nothing that identifies you:

- Only if you set a weather location: `geocoding-api.open-meteo.com` gets the place name, to find its coordinates (skipped when you give latitude and longitude). `api.weather.gov` and `api.open-meteo.com` get those coordinates, for the weather, at the start of a session and every 15 minutes. From `api.weather.gov` it asks for the nearest station, then follows the station link the response gives (also on `api.weather.gov`) for its latest observation. With no location set, it sends nothing.

No accounts, keys, analytics or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/workstation-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#workstation-window).
