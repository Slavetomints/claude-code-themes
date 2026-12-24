# Garden

A Japanese garden above the [Claude Code](https://claude.com/claude-code) prompt, and the whole garden on the welcome card. Part of [claude-code-themes](../README.md).

![The garden in spring, cherry blossom over the koi pond and the red bridge](../assets/garden-window/hero.png)

## What you see

- **A maple** leaning over the pond, its crown turning with the real season: cherry blossom and drifting petals in spring, deep green in summer, red and orange in autumn with the leaves falling, bare under snow in winter.
- **A koi pond** with the carp turning under the surface. It shimmers in a slow swell and rings with ripples when it rains.
- **A stone lantern** on the far bank, snow-capped in winter, lit at night and throwing its light across the water.
- **An arched red bridge** over the near end of the pond, and hills behind the garden.
- **The real weather** over it all: rain dimpling the pond, snow settling, fog softening the hills.
- **The Garden color theme** for the terminal: blossom pink, maple red, moss green, stone and lantern gold.

![The garden through the four seasons above the prompt](../assets/garden-window/seasons.png)

![At dawn in spring, dusk in autumn, and a summer night with the lantern lit](../assets/garden-window/story.png)

![Over the garden: clear, rain, snow, fog, a thunderstorm and an overcast sky](../assets/garden-window/weather.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install garden-window@slavetomints-themes
/plugin configure garden-window@slavetomints-themes
```

Set `weatherLocation` so the weather over the garden is yours, then pick **Garden** in `/theme`.

## Options

The shared options, the same as every theme (see the [repository README's options](../README.md#options)). The welcome card's title defaults to `GARDEN`, and like the other scenic themes it takes a title you set on any theme of the collection. The `season` option pins the garden to one season: cherry blossom in spring, red maples in autumn, snow in winter.

## Where the weather comes from

The same as every theme: the National Weather Service in the US (Open-Meteo elsewhere), looked up from the town you set. Nothing else is fetched; the sun, the season and the koi are worked out on your machine.
