# Garden

A Japanese garden above your Claude Code prompt in the terminal, and the whole garden on the welcome card: a maple leaning over a koi pond, an arched red bridge, a stone lantern on the far bank, and hills behind.

The garden turns with the real season. In spring the maple is heavy with cherry blossom and petals drift down; in summer it is deep green; in autumn it burns red and orange and the leaves fall; in winter it stands bare, snow on the ground and capping the lantern. The koi turn under the surface of the pond, which ripples in the rain, and at night the lantern glows and throws its light across the water. The weather over the garden is your real weather.

Pick **Garden** in `/theme`, set your town for the weather, and the garden is yours.

![The garden in spring, blossom over the koi pond](https://claude-themes.slavetomints.com/assets/img/rotate-garden-window.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install garden-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```text
/plugin install garden-window --marketplace Slavetomints/claude-code-themes
```

Set your town once on any theme with `/plugin configure`, so the weather over the garden is yours.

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

**Files.** It reads its own `palettes/` folder, and it writes one file: `~/.claude/themes/garden.json`, its terminal color theme for the season, which Claude Code's `/theme` reads. That file is a setting for how Claude Code looks; the theme rewrites it only when its contents change (a new season), and writes nothing else.

**Storage.** It keeps the latest weather and the nearest weather station in Claude Code's plugin storage on your machine, each replaced on the next refresh.

**Network.** Every request goes to a fixed `https` host listed in `network.hosts` in its `plugin.json`, carries the User-Agent `claude-code-themes (a Claude Code plugin)` and nothing that identifies you:

- Only if you set a weather location: `geocoding-api.open-meteo.com` gets the place name, to find its coordinates (skipped when you give latitude and longitude). `api.weather.gov` and `api.open-meteo.com` get those coordinates, for the weather, at the start of a session and every 15 minutes. From `api.weather.gov` it asks for the nearest station, then follows the station link the response gives (also on `api.weather.gov`) for its latest observation. With no location set, it sends nothing.

No accounts, keys, analytics or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/garden-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#garden-window).
