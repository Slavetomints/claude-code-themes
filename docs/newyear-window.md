# New Year

A city skyline at night above the [Claude Code](https://claude.com/claude-code) prompt, and the whole skyline on the welcome card. Part of [claude-code-themes](../README.md).

![The skyline on the welcome card: lit towers under fireworks, with HAPPY NEW YEAR across the sky](../assets/newyear-window/hero.png)

## What you see

- **A city skyline** of towers, their windows lit warm and cold and twinkling, with stars and your real weather over the rooftops.
- **A countdown by your own clock.** Earlier on New Year's Eve the skyline is quiet, with a clock counting down to midnight. In the last sixty seconds the **one-minute countdown** takes over, big numbers falling to one.
- **Fireworks at midnight.** The sky fills with bursts of gold, pink, blue and white over the city, the new year lit above it; they thin out across the next twenty minutes, then the city is quiet again.
- **Your real weather** drifts over the scene: snow, rain, fog or a clear cold sky, each its own, so the new year arrives in your weather.
- **It takes over on New Year's Eve and New Year's Day.** On December 31 and January 1, by your own clock, the skyline shows instead of whichever theme is picked in `/theme`. Set `takeOver` to `off` to leave it to `/theme`.
- **The New Year color theme** for the terminal: midnight blue, champagne gold, and fireworks pink and blue.

![The welcome card through the night: the quiet eve, the last minute, and fireworks at midnight](../assets/newyear-window/cards.png)

![Above the prompt, the three stages: the countdown clock, the last minute, and the fireworks](../assets/newyear-window/story.png)

![Over the city: clear, snow, rain, a thunderstorm, fog and a blizzard](../assets/newyear-window/weather.png)

![The skyline by day, picked any other time of year](../assets/newyear-window/summer.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install newyear-window@slavetomints-themes
/plugin configure newyear-window@slavetomints-themes
```

Set `weatherLocation` so the weather over the city is yours. Then, any day but December 31 and January 1, pick **New Year** in `/theme`; on those two days it takes over on its own.

## Options

The shared options, the same as every theme (see the [repository README's options](../README.md#options)), plus two of its own. The welcome card's title defaults to `HAPPY NEW YEAR`.

| Option | What it does | Default |
| --- | --- | --- |
| `takeOver` | `on` shows this theme on New Year's Eve and New Year's Day, by your clock, instead of whichever theme is picked in `/theme`. `off` leaves it to `/theme`. | `on` |
| `scene` | `auto` follows your clock: the quiet eve with its countdown clock, the last-minute countdown, fireworks at midnight, then the fireworks winding down. Pick `eve`, `countdown`, `midnight` or `after` to preview one. | `auto` |

Unlike the other themes, New Year keeps its own title (`HAPPY NEW YEAR` by default) rather than taking a title you set on another theme; a title you set on New Year itself still applies.

## Where the weather comes from

The same as every theme: the National Weather Service in the US (Open-Meteo elsewhere), looked up from the town you set. Nothing else is fetched; the clock, the sun, the countdown and the fireworks are worked out on your machine.
