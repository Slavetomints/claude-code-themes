# Space Station

A space station's cupola above the [Claude Code](https://claude.com/claude-code) prompt, looking down at the Earth wherever the real International Space Station is right now. Part of [claude-code-themes](../README.md).

![The view: daylight over the Pacific, sunrise over Africa, night over the US, aurora over Canada, a storm over you](../assets/space-window/views.png)

## What you see

- **The Earth below, where the ISS really is.** The station's position comes from [wheretheiss.at](https://wheretheiss.at) every minute; between fixes, and if the service can't be reached, it flies on a model of the ISS's orbit (51.6° inclination, a lap every 92.7 minutes).
- **The real sun on every point below.** Day and night, and the orange band of the terminator between them, sweep past about every 45 minutes, as they do for the crew.
- **Land and sea** from Natural Earth's world map, forests, deserts, steppe and tundra by latitude, ice caps and sea ice, and **snow** down to where it lies in this month in each hemisphere.
- **Clouds** in their usual places: the thunderstorm belt near the equator, clear skies under the subtropical highs, the storm tracks further out.
- **City lights** on the night side, and **lightning** flickering inside storm clouds in the tropics at night.
- **The aurora** in tall green and violet curtains when the station is far north or south on the night side, as bright as NOAA's planetary K index says it is right now.
- **Your weather**, when the station passes within sight of your weather location: your clouds, your snow, your storms and their lightning.
- **The atmosphere** as a thin line along the limb: blue by day, red and violet at sunrise and sunset, a faint green airglow at night.
- **Inside the cupola**: a bolted frame, a panel of blinking lights, and a pen drifting by in zero-g.
- **The welcome card**: the station itself, solar arrays, truss, radiators and modules, against the Earth, with your title.
- **The Space Station color theme** for the terminal.

![The welcome card](../assets/space-window/card.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install space-window@slavetomints-themes
/plugin configure space-window@slavetomints-themes
```

Set `weatherLocation` so your weather shows when the station passes over you. Then pick **Space Station** in `/theme`.

## Options

| Option | What it does | Default |
| --- | --- | --- |
| `weatherLocation` | Your town, like `Bozeman, Montana`, or `lat,lon`. Your weather shows below when the station passes near it. | empty |
| `temperatureUnit` | `F` or `C`, for the welcome card. | `F` |
| `title` | The big letters across the welcome card. | `ORBIT` |
| `weather` | `auto` shows your real weather. Pick a condition to preview it the next time the station passes near you. | `auto` |

## Privacy

On top of the weather lookups every theme makes (see the [repository README](../README.md#privacy)), the station fetches two public feeds that know nothing about you: the ISS's position from `api.wheretheiss.at` each minute, and the K index from NOAA's Space Weather Prediction Center (`services.swpc.noaa.gov`) each half hour. These two run whenever the theme is installed and enabled, with or without a location set, and even while another theme is the one showing in `/theme`. Whether the station is near you is worked out on your machine.

## Data

The land map is built from [Natural Earth](https://www.naturalearthdata.com)'s 1:110m land polygons, which are in the public domain, by `tools/build-land-mask.py`.
