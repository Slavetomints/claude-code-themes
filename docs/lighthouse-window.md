# Lighthouse

A lighthouse on a rocky coast above the [Claude Code](https://claude.com/claude-code) prompt, and the whole shore on the welcome card. Part of [claude-code-themes](../README.md).

![The coast on the welcome card: the banded tower, the sea, and the beam sweeping the night](../assets/lighthouse-window/hero.png)

## What you see

- **A lighthouse** on the headland, a tapered tower banded red and white, with a lantern room and gallery at the top.
- **The sea** rolling out to the horizon, darker and greener with depth, the swell catching the light.
- **The beam** at night: the lantern turns and a shaft of light sweeps out across the sky and the water, brightest where fog catches it; the lantern flares as it swings toward you.
- **Real surf.** Whitecaps and spray build with the real wind; in a storm the waves crash white on the rocks and lightning flickers over the water.
- **Fog** rolls in off the sea and softens the whole coast.
- **The sun or moon** low over the water, its light glittering in a shimmering path down the swell.
- **The season** in the grass on the clifftop and the color of the sky and sea.
- **The Lighthouse color theme** for the terminal: beam gold, sea blue, foam white and weathered red.

![The coast through the day: by day, at dusk, and at night with the beam](../assets/lighthouse-window/cards.png)

![Above the prompt: day, dusk and the beam at night](../assets/lighthouse-window/story.png)

![Over the water: clear, rain, fog, a thunderstorm, snow and wind](../assets/lighthouse-window/weather.png)

![The shore through the four seasons](../assets/lighthouse-window/seasons.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install lighthouse-window@slavetomints-themes
/plugin configure lighthouse-window@slavetomints-themes
```

Set `weatherLocation` so the weather and surf are yours, then pick **Lighthouse** in `/theme`.

## Options

The shared options, the same as every theme (see the [repository README's options](../README.md#options)). The welcome card's title defaults to `LIGHTHOUSE`, and like the other scenic themes it takes a title you set on any theme of the collection.

## Where the weather comes from

The same as every theme: the National Weather Service in the US (Open-Meteo elsewhere), looked up from the town you set. Nothing else is fetched; the sun, the season and the turning of the beam are worked out on your machine.
