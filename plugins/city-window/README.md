# City Skyline

A high-rise window above your Claude Code prompt in the terminal, looking out at a city skyline, and the whole skyline on the welcome card. Chicago is the first city: Willis Tower, the Hancock, Trump Tower and Marina City, the L on its elevated tracks, Lake Michigan and the Navy Pier wheel.

The city runs on its own clock and sky: the **time of day** follows the sun's real height over the city, so windows light up and beacons blink after dark there, the welcome card shows the city's own local time (labeled "local time"; set `clock` to `mine` for yours), and the **weather** is the city's own, from the National Weather Service, with low cloud swallowing the towers on gloomy days. The **season** comes from the calendar: the lake ices over in winter and sailboats come out in summer. The color theme in `/theme` is named for the city.

![Chicago's skyline at night on the welcome card](https://claude-themes.slavetomints.com/assets/img/rotate-city-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install city-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install city-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Chicago** in `/theme`. There's no location to set: the city shows its own weather and time.

**Network:** `api.weather.gov` and `api.open-meteo.com`, every 15 minutes, with the city's own coordinates (never yours), whether or not you've set a location anywhere. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/<city>.json` (the city you picked, like `chicago.json`) and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/city-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#city-window).
