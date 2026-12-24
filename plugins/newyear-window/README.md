# New Year

A city skyline at night above your Claude Code prompt in the terminal, and the whole skyline on the welcome card: towers with warm and cold lit windows twinkling across them, stars overhead, your real weather drifting past, and fireworks over the city when the clock turns.

The night follows your own clock. Earlier on New Year's Eve the skyline is quiet, with a countdown clock ticking toward midnight. In the last sixty seconds the one-minute countdown takes over, big numbers falling to one. At midnight fireworks erupt over the city and the new year lights up the sky; they thin out across the next twenty minutes and then the city is quiet again. The weather is yours, so the new year can arrive through snow, rain or a clear cold sky.

On New Year's Eve and New Year's Day it takes over from whichever theme is showing; set `takeOver` to `off` to leave it to `/theme`. Any other day, pick **New Year** in `/theme`. The `scene` option previews the eve, the countdown, midnight or the fireworks winding down.

![The skyline and fireworks at midnight](https://claude-themes.slavetomints.com/assets/img/rotate-newyear-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install newyear-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install newyear-window --marketplace Slavetomints/claude-code-themes
```

Set your town once on any theme with `/plugin configure`, so the weather over the city is yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/newyear.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/newyear-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#newyear-window).
