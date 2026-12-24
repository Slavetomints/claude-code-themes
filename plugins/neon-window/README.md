# Neon City

An invented neon megacity, Halcyon, above your Claude Code prompt in the terminal: its skyline from a high floor, with glowing signs, holographic billboards, sky-bridges, flying cars and searchlights sweeping the smog. The welcome card shows the whole megacity: a megastructure, a holographic jellyfish, an airship, light trails and a channel mirroring it all.

The **season** comes from the calendar, the **time of day** from the sun's real height (by day the city goes gray and only the billboards run), and the **weather** from the National Weather Service for your town, so rain catches the neon when it is raining where you are.

![Halcyon, a neon megacity, in the rain](https://claude-themes.slavetomints.com/assets/img/rotate-neon-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install neon-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install neon-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Halcyon** in `/theme`, and set your town with `/plugin configure neon-window@slavetomints-themes` so the weather and the sun are yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/halcyon.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/neon-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#neon-window).
