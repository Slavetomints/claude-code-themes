# City

A high-rise window above the [Claude Code](https://claude.com/claude-code) prompt looking out at a real city skyline, part of [claude-code-themes](../README.md). Pick one of eleven cities with the `city` option; each draws its own landmarks, water and weather. For a city's landmarks and previews, follow its page below.

![Chicago on a snowy night](../assets/city-window/chicago/hero.png)

## The cities

| City | Looking out on |
| --- | --- |
| [Chicago](cities/chicago.md) | The skyline from a high-rise, west of the Loop. |
| [New York](cities/new-york.md) | Manhattan from the water, the harbor opening out. |
| [London](cities/london.md) | London along the Thames, the Eye turning on the bank. |
| [Tokyo](cities/tokyo.md) | Tokyo toward the bay, red Tokyo Tower and the Skytree. |
| [Paris](cities/paris.md) | Paris across the rooftops, Montmartre to La Defense. |
| [Toronto](cities/toronto.md) | Toronto toward the lake, the CN Tower over the city. |
| [Hong Kong](cities/hong-kong.md) | Hong Kong across Victoria Harbour, dense with towers. |
| [Los Angeles](cities/los-angeles.md) | Downtown LA under a wide sky, sprawling into the haze. |
| [Seattle](cities/seattle.md) | Seattle toward the Sound, the Space Needle on the skyline. |
| [San Francisco](cities/san-francisco.md) | San Francisco and the Golden Gate across the strait. |
| [Sydney](cities/sydney.md) | Sydney, the Opera House and the Harbour Bridge on the water. |

## What every city does

- Its real landmarks at sensible relative heights, among the ordinary towers, with water (a lake, bay or harbour) where that is a defining feature and none where it isn't.
- Its own weather, sun and local time, from the city's coordinates, with low cloud that swallows the tallest towers on gloomy days.
- After dark the windows light up and red beacons blink; the movers keep going (the L, a Ferris wheel, ferries and junks, planes); sailboats and fireworks come out on summer nights.
- The four seasons, the four times of day and every weather. The welcome card shows the skyline as a panorama with the city's name across the sky, and the terminal color theme follows the season on its own.

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install city-window@slavetomints-themes
/plugin configure city-window@slavetomints-themes
```

Set the `city` option, then pick the city's name in `/theme`. The city shows its own weather, sun and local time, so there's no location to set; set `clock` to `mine` to see it on your hours instead.

## Options

Everything in the [repository README's options](../README.md#options), plus:

| Option | What it does | Default |
| --- | --- | --- |
| `city` | Which city's skyline to look out on: `chicago`, `new-york`, `los-angeles`, `seattle`, `san-francisco`, `london`, `paris`, `tokyo`, `hong-kong`, `toronto` or `sydney`. | required (pick one) |
| `clock` | `place` shows the city's own local time on the welcome card (labeled "local time") and its own sun; `mine` shows your clock, with the city's sky on your hours. | `place` |
| `title` | The big letters across the welcome card. Empty uses the city's name. | empty |

## Adding a city

A city is a data file in `plugins/city-window/hooks/cities/`: where its water is (left out when a river or bay isn't a defining feature, like Paris or Los Angeles), the colors of its ordinary buildings, its landmarks built from parts (blocks, tapers, cylinders, spires, antennas, pyramids, rings, a flat bridge, a facade screen, and the Eiffel Tower's lattice), and what moves through it (an elevated train, a wheel on a pier, sailboats, planes, fireworks, a suspension or arch bridge across the water like San Francisco's Golden Gate or Sydney's Harbour Bridge, and the Opera House's shells). Add the file, list it in `cities/index.ts` and in the `city` option's choices in `plugin.json`, give it a page under `docs/cities/`, and the engine draws the rest. [CONTRIBUTING](../CONTRIBUTING.md#add-a-city) walks through it; `cities/chicago.ts` is a full example.
