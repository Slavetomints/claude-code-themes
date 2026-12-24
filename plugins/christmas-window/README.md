# Christmas

A living room on Christmas Eve above your Claude Code prompt in the terminal, and the whole room on the welcome card: a tree with twinkling lights and a star, a fire crackling under a mantel hung with stockings, milk and cookies on a side table, and a wall clock showing the real time.

The night follows your own clock. Before midnight on Christmas Eve the stockings hang empty and the cookies wait. Around midnight the view goes up on the roof, where Santa stands in the chimney and his sleigh and reindeer wait on the snow. From midnight on, the stockings are full, there are presents under the tree and the cookies are half eaten. The window shows your real weather and the neighbors' lights, and a Christmas south of the equator looks like summer outside.

On December 24 and 25 it takes over from whichever theme is showing; set `takeOver` to `off` to leave it to `/theme`. Any other day, pick **Christmas** in `/theme`. The `scene` option previews the eve, the visit or the morning.

![The living room on Christmas morning](https://claude-themes.slavetomints.com/assets/img/rotate-christmas-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install christmas-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install christmas-window --marketplace Slavetomints/claude-code-themes
```

Set your town once on any theme with `/plugin configure`, so the weather through the window is yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/christmas.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/christmas-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#christmas-window).
