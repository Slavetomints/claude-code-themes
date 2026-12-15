# City Skyline

A high-rise window above your Claude Code prompt in the terminal, looking out at a city skyline, and the whole skyline on the welcome card. Chicago is the first city: Willis Tower, the Hancock, Trump Tower and Marina City, the L on its elevated tracks, Lake Michigan and the Navy Pier wheel.

The **season** comes from the calendar (the lake ices over in winter, sailboats come out in summer), the **time of day** from the sun's real height, so windows light up and beacons blink after dark, and the **weather** from the National Weather Service, with low cloud swallowing the towers on gloomy days. The color theme in `/theme` is named for the city.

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

Then pick **Chicago** in `/theme`, and set your town with `/plugin configure city-window@slavetomints-themes` so the weather and the sun are yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/city-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#city-window).
