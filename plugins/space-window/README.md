# Space Station

A space station's cupola above your Claude Code prompt in the terminal, looking down at the Earth wherever the real International Space Station is right now, and the station itself on the welcome card.

The view follows the station, not your calendar: a sunrise or sunset sweeps past about every 45 minutes, city lights and lightning show on the night side, and the aurora glows as brightly as NOAA's planetary K index says it is tonight. When the station passes over your town, the clouds below are your own weather. This theme has no `season` or `timeOfDay` option, because its light comes from the orbit.

![The International Space Station over the Earth at sunrise](https://claude-themes.slavetomints.com/assets/img/rotate-space-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install space-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install space-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Space Station** in `/theme`, and set your town with `/plugin configure space-window@slavetomints-themes` so the clouds below are yours when the station passes over.

**Network:** `api.wheretheiss.at` every minute, `api.open-meteo.com` every 5 minutes for the weather under the station (its coordinates, not yours) and `services.swpc.noaa.gov` every 30 minutes, with or without a location; also `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com` when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/space-station.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/space-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#space-window).
