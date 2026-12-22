# City

A high-rise window above the [Claude Code](https://claude.com/claude-code) prompt looking out at a city skyline, part of [claude-code-themes](../README.md). Eleven cities so far, from Chicago to Sydney; more to come.

![Chicago on a snowy night](../assets/city-window/chicago/hero.png)

## What you see

- **Chicago from a high-rise west of the Loop, looking east:** Marina City's corncobs, Willis Tower with its two masts, St. Regis, Trump Tower and its spire, the Aon Center, and the Hancock with its X-bracing, among the city's ordinary towers.
- **Lake Michigan** out to the horizon, iced along the shore in winter, with **Navy Pier** and its wheel.
- **The L** coming through on its elevated track every so often, and water tanks on the near rooftops.
- **At night** the windows light up (a few switching on and off as the night goes), red beacons blink on the masts, and the wheel turns in color.
- **In summer** sailboats on the lake by day, and Navy Pier's fireworks on Wednesday and Saturday nights.
- **The city's own weather and time**: the weather is the city's, from the National Weather Service, with low cloud that swallows the tops of the tallest towers on gloomy days, and the welcome card's clock shows the city's local time.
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

Then pick **Chicago** in `/theme`. The city shows its own weather, sun and local time, so there's no location to set; set `clock` to `mine` to see it on your hours instead.

## Options

Everything in the [repository README's options](../README.md#options), plus:

| Option | What it does | Default |
| --- | --- | --- |
| `city` | Which city's skyline to look out on: `chicago`, `new-york`, `los-angeles`, `seattle`, `san-francisco`, `london`, `paris`, `tokyo`, `hong-kong`, `toronto` or `sydney`. | required (pick one) |
| `clock` | `place` shows the city's own local time on the welcome card (labeled "local time") and its own sun; `mine` shows your clock, with the city's sky on your hours. | `place` |
| `title` | The big letters across the welcome card. Empty uses the city's name. | empty |

## Adding a city

A city is a data file in `plugins/city-window/hooks/cities/`: where its water is (left out when a river or bay isn't a defining feature, like Paris or Los Angeles), the colors of its ordinary buildings, its landmarks built from parts (blocks, tapers, cylinders, spires, antennas, pyramids, rings, a flat bridge, a facade screen, and the Eiffel Tower's lattice), and what moves through it (an elevated train, a wheel on a pier, sailboats, planes, fireworks, a suspension or arch bridge across the water like San Francisco's Golden Gate or Sydney's Harbour Bridge, and the Opera House's shells). Add the file, list it in `cities/index.ts` and in the `city` option's choices in `plugin.json`, and the engine draws the rest. [CONTRIBUTING](../CONTRIBUTING.md#add-a-city) walks through it; `cities/chicago.ts` is a full example.
