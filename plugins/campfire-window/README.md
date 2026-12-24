# Campfire

A camp under the real night sky above your Claude Code prompt in the terminal: the whole horizon around the camp, with a tent and a fire, and on the welcome card a clearing in the mountains with the constellations traced across the sky.

The sky is the real one for your location and the current minute: about 1,600 stars, the planets, the Moon at its true phase, the Milky Way on dark nights and meteor showers on their peak nights, all worked out on your machine. The **season** changes the land, the **time of day** follows the sun, and the **weather** from the National Weather Service hides the stars behind cloud and makes the fire sputter in the rain.

![A campfire under the Milky Way](https://claude-themes.slavetomints.com/assets/img/rotate-campfire-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install campfire-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install campfire-window --marketplace Slavetomints/claude-code-themes
```

Then pick **Campfire** in `/theme`, and set your town with `/plugin configure campfire-window@slavetomints-themes` so the weather and the sun are yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/campfire.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/campfire-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#campfire-window).

The star catalog comes from [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD-3-Clause); its license is in [STARS-LICENSE](STARS-LICENSE).
