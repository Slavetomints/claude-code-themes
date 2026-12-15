# City

A high-rise window above the [Claude Code](https://claude.com/claude-code) prompt looking out at a city skyline, part of [claude-code-themes](../README.md). Chicago first; more cities to come.

![Chicago on a snowy night](../assets/city-window/chicago/hero.png)

## What you see

- **Chicago from a high-rise west of the Loop, looking east:** Marina City's corncobs, Willis Tower with its two masts, St. Regis, Trump Tower and its spire, the Aon Center, and the Hancock with its X-bracing, among the city's ordinary towers.
- **Lake Michigan** out to the horizon, iced along the shore in winter, with **Navy Pier** and its wheel.
- **The L** coming through on its elevated track every so often, and water tanks on the near rooftops.
- **At night** the windows light up (a few switching on and off as the night goes), red beacons blink on the masts, and the wheel turns in color.
- **In summer** sailboats on the lake by day, and Navy Pier's fireworks on Wednesday and Saturday nights.
- **The weather**, the same as every theme, plus low cloud that swallows the tops of the tallest towers on gloomy days.
- **The welcome card**: the skyline as a panorama with the city's name across the sky.
- **The Chicago color theme** for the terminal, whose colors change with the season by themselves.

![The window through the seasons](../assets/city-window/chicago/seasons.png)

![Dawn, day, dusk and night](../assets/city-window/chicago/times-of-day.png)

![Rain, a thunderstorm, heavy snow, fog, smoke and a tornado](../assets/city-window/chicago/weather.png)

![The welcome card](../assets/city-window/chicago/cards.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install city-window@slavetomints-themes
/plugin configure city-window@slavetomints-themes
```

Set `weatherLocation` to your own town to see the skyline under your sky, or to `Chicago, Illinois` to see Chicago's. Then pick **Chicago** in `/theme`.

## Options

Everything in the [repository README's options](../README.md#options), plus:

| Option | What it does | Default |
| --- | --- | --- |
| `city` | Which city's skyline to look out on. | `chicago` |
| `title` | The big letters across the welcome card. Empty uses the city's name. | empty |

## Adding a city

A city is a data file in `plugins/city-window/hooks/cities/`: where its water is, the colors of its ordinary buildings, its landmarks built from a few parts (blocks, tapers, cylinders, spires and antennas), and what moves through it (an elevated train, a wheel on a pier, sailboats, planes, fireworks). Add the file, list it in `cities/index.ts` and in the `city` option's choices in `plugin.json`, and the engine draws the rest. See `cities/chicago.ts` for a full example.
