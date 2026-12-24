# Christmas

A living room on Christmas Eve above the [Claude Code](https://claude.com/claude-code) prompt, and the whole room on the welcome card. Part of [claude-code-themes](../README.md).

![The living room on the welcome card: a tree, a fire under a mantel of stockings, a window onto a snowy night](../assets/christmas-window/hero.png)

## What you see

- **A fire** crackling in the hearth, throwing sparks and lighting the room, under a mantel hung with stockings.
- **A tree** with twinkling lights and a star, and strings of lights along the ceiling and the mantel.
- **A window** onto your real weather and the neighbors' lit windows across the way: snow piling on the sill, rain on the glass, fog swallowing the street, each weather its own.
- **A wall clock** showing the real time, and milk and cookies waiting on a side table.
- **The night tells a story by your own clock.** Before midnight on Christmas Eve the stockings hang empty and the cookies wait. Around midnight **the view goes up on the roof**, where Santa stands in the chimney and his sleigh and reindeer wait on the snow. From midnight on, the stockings are full, there are presents under the tree and the cookies are half eaten. Through Twelfth Night the room stays in its after-Santa state.
- **South of the equator** it's summer outside the window, so a Christmas there looks like one.
- **It takes over on December 24 and 25.** On those two days, by your own clock, the room shows instead of whichever theme is picked in `/theme`. Set `takeOver` to `off` to leave it to `/theme`.
- **The Christmas color theme** for the terminal: holly green, berry red, tinsel gold and snow.

![The welcome card through the night: the eve at dusk, Santa on the roof at midnight, the morning by day](../assets/christmas-window/cards.png)

![Above the prompt, the three stages: the empty eve, Santa on the roof, and the morning after](../assets/christmas-window/story.png)

![Through the window: clear, snow, rain, a thunderstorm, fog and a blizzard](../assets/christmas-window/weather.png)

![A Christmas south of the equator: summer through the window](../assets/christmas-window/summer.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install christmas-window@slavetomints-themes
/plugin configure christmas-window@slavetomints-themes
```

Set `weatherLocation` so the weather through the window is yours. Then, any day but December 24 and 25, pick **Christmas** in `/theme`; on those two days it takes over on its own.

## Options

The shared options, the same as every theme (see the [repository README's options](../README.md#options)), plus two of its own. The welcome card's title defaults to `MERRY CHRISTMAS`.

| Option | What it does | Default |
| --- | --- | --- |
| `takeOver` | `on` shows this theme on December 24 and 25, by your clock, instead of whichever theme is picked in `/theme`. `off` leaves it to `/theme`. | `on` |
| `scene` | `auto` follows your clock: the empty eve, Santa on the roof at midnight, then the morning after. Pick `eve`, `visit` or `morning` to preview one. | `auto` |

Unlike the other themes, Christmas keeps its own title (`MERRY CHRISTMAS` by default) rather than taking a title you set on another theme; a title you set on Christmas itself still applies.

## Where the weather comes from

The same as every theme: the National Weather Service in the US (Open-Meteo elsewhere), looked up from the town you set. Nothing else is fetched; the clock, the sun and the story of the night are worked out on your machine.
