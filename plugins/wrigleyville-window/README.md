# Wrigleyville

A box at Wrigley Field above your Claude Code prompt in the terminal, and the red marquee at Clark and Addison on the welcome card.

From the box you look out over the field: the diamond and the players, the striped outfield grass, the ivy on the outfield wall, the old green scoreboard over center field with its clock and pennants, the video boards, the bleachers, and the rooftops across Waveland and Sheffield. The ivy turns with the real season: light green in spring, deep green in summer, red in autumn, bare in winter. From April to September a game is on, with a full house, the lights on for a night game and the tarp out in a rain delay; the rest of the year the park sits empty, under snow in winter. The welcome card is the marquee itself, WRIGLEY FIELD, HOME OF CHICAGO CUBS, with your title on its message board. The weather, the sun and the clock are Chicago's own.

Pick **Wrigleyville** in `/theme` and you're in the box.

![The view from a box at Wrigley Field](https://claude-themes.slavetomints.com/assets/img/rotate-wrigleyville-window.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install wrigleyville-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```text
/plugin install wrigleyville-window --marketplace Slavetomints/claude-code-themes
```

There's no location to set: the weather comes from Wrigley Field.

**Network:** `api.weather.gov` and `api.open-meteo.com`, for the weather at Wrigley Field (its coordinates, never yours). No accounts, keys or tracking.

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

**Files.** It reads its own `palettes/` folder, and it writes one file: `~/.claude/themes/wrigleyville.json`, its terminal color theme for the season, which Claude Code's `/theme` reads. That file is a setting for how Claude Code looks; the theme rewrites it only when its contents change (a new season), and writes nothing else.

**Storage.** It keeps the latest weather and the nearest weather station in Claude Code's plugin storage on your machine, each replaced on the next refresh.

**Network.** Every request goes to a fixed `https` host listed in `network.hosts` in its `plugin.json`, carries the User-Agent `claude-code-themes (a Claude Code plugin)` and nothing that identifies you:

- `api.weather.gov` and `api.open-meteo.com`: the weather at Wrigley Field (its coordinates, never yours), at the start of a session and every 15 minutes. From `api.weather.gov` it asks for that point's nearest station, then follows the station link the response gives (also on `api.weather.gov`) for its latest observation.

No accounts, keys, analytics or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/wrigleyville-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#wrigleyville-window).
