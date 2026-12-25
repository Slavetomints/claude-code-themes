# Workstation

A desk by a window above the [Claude Code](https://claude.com/claude-code) prompt, and the whole corner of the room on the welcome card. Part of [claude-code-themes](../README.md).

![The retro desk at night on the welcome card: the CRT glowing green over the keyboard, the lamp on](../assets/workstation-window/hero.png)

## What you see

- **Your pick of desk**, set by the `style` option:
  - **Retro**: a beige tower with its drive bays, floppy slot and flickering drive light, and a CRT glowing green text with scanlines. Manuals and floppies are stacked beside it, a sticky note on the monitor, a banker's lamp, and a cork board of notes on the striped wallpaper.
  - **Modern**: a power user's desk. Three monitors share one arm: a portrait one of code, an ultrawide with a file tree and an editor, and a load graph. Beside them stand a black tower with RGB fans behind its mesh, headphones on a stand, a plant and an arched lamp. The mechanical keyboard is lit key by key on a big desk mat, and bias lighting glows on the wall.
- **Screens that work.** The shell types its commands a letter at a time and prints their output. The editors fill with code, the current line highlighted, and the load graph moves along with the odd spike.
- **The window beside the desk**, on your real weather: the sky and clouds, the houses across the street (retro) or the city (modern), and a street tree in its season, bare and snowy, in blossom, green, or turned.
- **Weather on the glass.** Rain beads and trickles down it, snow, sleet or hail piles up along its bottom, freezing rain hangs icicles and glazes it, fog closes in, and lightning lights the room.
- **The light in the room.** At night the room goes dark but for the screens and the lamp, the CRT throwing green across the keyboard. Dawn and dusk dim it halfway, and a gray or stormy day dims it too, so the screens stand out.
- **Something seasonal on the desk**: a pumpkin in October, a little tree in December, by your own clock.
- **The Workstation color theme** for the terminal: phosphor green, amber and editor purple.

![The welcome cards: the retro desk by day, the modern desk at night](../assets/workstation-window/cards.png)

![Above the prompt, retro: day, dusk and night](../assets/workstation-window/story.png)

![Above the prompt, modern: day, dusk and night](../assets/workstation-window/modern.png)

![Out the window: clear, rain, snow, a thunderstorm, fog and wind](../assets/workstation-window/weather.png)

![The retro desk through the four seasons, with the little tree in December and the pumpkin in October](../assets/workstation-window/seasons.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install workstation-window@slavetomints-themes
/plugin configure workstation-window@slavetomints-themes
```

Set `weatherLocation` so the weather out the window is yours, set `style` to `retro` or `modern`, then pick **Workstation** in `/theme`.

## Options

- `style`: `retro` (the default) for the beige tower and green CRT, or `modern` for the power user's desk.

The rest are the shared options, the same as every theme (see the [repository README's options](../README.md#options)). The welcome card's title defaults to `WORKSTATION`, and like the other scenic themes it takes a title you set on any theme of the collection.

## Where the weather comes from

The same as every theme: the National Weather Service in the US (Open-Meteo elsewhere), looked up from the town you set. Nothing else is fetched; what's on the screens, the season and the light in the room are worked out on your machine.
