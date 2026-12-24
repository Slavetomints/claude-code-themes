# Neon City

An invented neon megacity, **Halcyon**, for [Claude Code](https://claude.com/claude-code): its skyline from a high floor above the prompt, and its main street at street level on the welcome card. Part of [claude-code-themes](../README.md).

![Halcyon in the rain](../assets/neon-window/hero.png)

## What you see

- **The skyline from a high floor**: an arcology stepping up on the left, a holo-tower, a needle ringed in light, twin towers joined by sky-bridges and a corporate wedge, with the city's towers packed between them.
- **Neon**: glowing edges on the towers, stacked signs down their faces (a few with a dying tube), holographic billboards rolling with color, a maglev threading the blocks, flying cars streaming along three lanes, and searchlights sweeping the smog at night.
- **Smog** lying low and colored over the city, violet by night and brown by day.
- **The whole megacity on the welcome card**: a violet sky glowing magenta at the horizon, searchlights in the smog, a sea of far towers, a colossal megastructure rising out of the frame, a giant holographic jellyfish, an airship with a rolling ad, flying cars trailing light, an elevated highway streaming headlights and taillights, a channel of water mirroring it all, and your title as a huge neon sign in the sky with a letter on the blink.
- **The weather**, the same as every theme. Rain is where it shines: the street goes wet and mirrors every sign, the rain catches their colors, and umbrellas come out. Snow turns the street white with tire tracks.
- **The hour**: the signs come on at dusk and buzz all night; by day the city is gray and smoggy and only the billboards keep running.
- **The Halcyon color theme** for the terminal: near-black violet with hot pink and cyan.

![The skyline in rain, a thunderstorm, heavy snow, fog, smoke and a clear night](../assets/neon-window/weather.png)

![Dawn, day, dusk and night](../assets/neon-window/times-of-day.png)

![The welcome card: a clear night, rain, snow, dusk, a smoky day](../assets/neon-window/cards.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install neon-window@slavetomints-themes
/plugin configure neon-window@slavetomints-themes
```

Set `weatherLocation` so the weather and the hour are yours. Then pick **Halcyon** in `/theme`.

## Options

Everything in the [repository README's options](../README.md#options), plus:

| Option | What it does | Default |
| --- | --- | --- |
| `city` | Which neon city to look out on. | `halcyon` |
| `title` | The neon sign across the street. Empty uses the city's name. | empty |

## Adding a neon city

A neon city is a city like any other (see [Adding a city](city-window.md#adding-a-city)) with a `neon` block: the colors of its signs, how many billboards, flying-car lanes and searchlights it has, and how thick its smog lies; and a `sky` of its own. See `plugins/neon-window/hooks/cities/halcyon.ts`.
