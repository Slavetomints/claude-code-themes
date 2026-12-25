# Diner

A booth by the window of an all-night diner, above the [Claude Code](https://claude.com/claude-code) prompt and on the welcome card. Part of [claude-code-themes](../README.md).

![The diner at night in the rain on the welcome card: the pink sign backwards in the window, a man in a hat at the counter](../assets/diner-window/hero.png)

## What you see

- **The neon sign in the window.** It faces the street, so from inside DINER reads backwards. It's off on a clear day, on from dusk and in gloomy weather, and now and then a letter buzzes out and the pink light in the room drops with it.
- **Your table**, between two red vinyl benches: a mug of coffee, steaming, the condiments, and a slice of the season's pie. Key lime in spring, cherry in summer, pumpkin in autumn, chocolate in winter; the pie case on the counter has the same. A wider terminal gets more booths, with a burger and a strawberry shake at the next one.
- **The counter**: red stools on a checkered floor, a coffee machine, the menu, a neon clock, and the bright kitchen through the pass with its tickets and its cook. The waitress walks the counter with the coffee pot, stopping here and there.
- **The regulars.** A few guests take the stools by day. Late at night there's only one, in a hat.
- **The street outside**: storefronts, a gas station under its canopy, street trees in their season, cars both ways and people on the sidewalk. Busy by day, quiet at night, with headlights, lit shop windows and streetlamps.
- **Your real weather.** Rain runs down the glass and the neon and headlights smear across the wet road. Snow, sleet or hail piles up along the bottom of the window, freezing rain hangs icicles, fog hides the far side of the street, and lightning lights the room.
- **The light in the room.** At night it's the sign's pink on the booths, the warm lamps and the kitchen, and dark in between. Dawn and dusk dim it halfway, and a stormy day a little.
- **The Diner color theme** for the terminal: neon pink, teal and mustard.

![The welcome cards, by day and at night](../assets/diner-window/cards.png)

![Above the prompt: day, dusk and night](../assets/diner-window/story.png)

![Out the window at night: clear, rain, snow, a thunderstorm, fog and wind](../assets/diner-window/weather.png)

![The four seasons, each with its trees and its pie](../assets/diner-window/seasons.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install diner-window@slavetomints-themes
/plugin configure diner-window@slavetomints-themes
```

Set `weatherLocation` so the weather out the window is yours, then pick **Diner** in `/theme`.

## Options

The shared options, the same as every theme (see the [repository README's options](../README.md#options)). The welcome card's title defaults to `DINER`, and like the other scenic themes it takes a title you set on any theme of the collection. The sign in the window always says DINER.

## Where the weather comes from

The same as every theme: the National Weather Service in the US (Open-Meteo elsewhere), looked up from the town you set. Nothing else is fetched; the season and the light in the room are worked out on your machine.
