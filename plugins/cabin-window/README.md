# Cabin Window

A pixel-art window above your Claude Code prompt in the terminal, looking out over a lake in the woods, and a log cabin on the welcome card at the start of each session.

The view follows the real world. The **season** comes from the calendar for your hemisphere: ducks on the lake in spring, a rowboat in summer, falling leaves in autumn, and the lake frozen under snow in winter. The **time of day** comes from the sun's real height where you are, so stars come out and a candle is lit on the sill at night. The **weather** is what the National Weather Service last reported for your town, with rain on the glass, snow piling in the corners, fog, smoke and lightning, each with its own look.

![The cabin's welcome card on a snowy night](https://claude-themes.slavetomints.com/assets/img/rotate-cabin-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install cabin-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install cabin-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Cabin** in `/theme`, and set your town with `/plugin configure cabin-window@slavetomints-themes` so the weather and the sun are yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/cabin-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#cabin-window).
