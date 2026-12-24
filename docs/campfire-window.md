# Starlit Camp

A camp under the real night sky above the [Claude Code](https://claude.com/claude-code) prompt, and a campfire in a mountain clearing on the welcome card. Part of [claude-code-themes](../README.md).

![A winter night: the camp in a mountain clearing, the constellations traced across the sky](../assets/campfire-window/hero.png)

## What you see

- **The real sky, right now, over you.** Every star down to magnitude 5 (about 1,600 of them, from the Yale Bright Star Catalogue) stands where it actually is for your location and the current minute, and the sky wheels slowly through the night just as the real one does. Bright stars show their colors: Betelgeuse orange, Rigel blue-white.
- **The planets**: Venus, Mars, Jupiter and Saturn at their real places and brightness.
- **The Moon** at its real place and its real phase, waxing on the correct side, with a halo on clear nights. A bright Moon washes out the faint stars and the Milky Way, as it does outdoors.
- **The Milky Way** on dark, clear, moonless nights: thick and bright toward Sagittarius, split by the Great Rift, mottled with star clouds. In summer it rises out of the southern mountains.
- **Shooting stars**: the odd one any night, and many more around the peaks of the big showers (the Quadrantids, Lyrids, Eta Aquariids, Delta Aquariids, Perseids, Orionids, Leonids, Geminids and Ursids).
- **The Sun** by day at its real place, and dawn and dusk glowing on the side of the sky it's rising or setting on.
- **Above the prompt**, the whole horizon around the camp, all 360 degrees of it, with the fire and a tent in the middle.
- **On the welcome card**, a clearing in the mountains facing the equator (south in the northern hemisphere, north in the southern), tall pines either side, a tent with a lantern glowing inside, log benches, a marshmallow held out to the flames, a woodpile and a stump with an axe in it, and the constellations' stick figures traced faintly across the sky. Your title is in the sky.
- **The fire** flickers, throws sparks and smoke and lights the ground around it. Wind leans the flames and sparks downwind. Rain or snow makes it sputter and hiss steam, and a downpour, a thunderstorm, hail or a blizzard beats it down to smoldering coals.
- **The seasons**: wildflowers and blossom in spring, fireflies on summer nights and butterflies by day, autumn color in the trees and leaves on the ground, snow on everything in winter (and whenever it's snowing).
- **The weather**, the same as every theme: clouds drift across the stars, overcast hides them, fog swallows the mountains and glows with firelight, and lightning, funnel clouds, smoke and the rest each look their own.
- **The Starlit Camp color theme** for the terminal, in firelight on a night sky, shifting with the season.

![The welcome card through the seasons: a winter night, a spring dusk, a summer night with the Milky Way, an autumn day](../assets/campfire-window/cards.png)

![Above the prompt, through the seasons at night](../assets/campfire-window/seasons.png)

![Dawn, day, dusk and night in summer](../assets/campfire-window/times-of-day.png)

![Partly cloudy, rain, a thunderstorm, snow, fog and wind](../assets/campfire-window/weather.png)

![The welcome card in rain, a blizzard and smoke](../assets/campfire-window/card-weather.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install campfire-window@slavetomints-themes
/plugin configure campfire-window@slavetomints-themes
```

Set `weatherLocation` so the weather, the hour and the sky are yours. Without one, the sky is worked out for a latitude of 40 degrees north at the longitude your clock's time zone implies. Then pick **Starlit Camp** in `/theme`.

## Options

The same as every theme; see the [repository README's options](../README.md#options). The welcome card's title defaults to `STARLIT CAMP`.

## Where the sky comes from

Nothing is fetched for it. The stars and constellation figures are built into the plugin (from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn, BSD-3-Clause; see `plugins/campfire-window/STARS-LICENSE`), and their positions, the Moon, the planets and the meteor showers come from standard low-precision almanac formulas, accurate to well under a pixel. `tools/build-sky.py` rebuilds the catalog.
